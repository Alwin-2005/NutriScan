"""
main.py
-------
NutriScan FastAPI backend with:
- GET  /health
- GET  /scan/barcode/{barcode}  (Open Food Facts + ML NOVA fallback)
- POST /scan/dish               (ONNX Dish Classifier + Indian Dish Nutrition Table)

Run locally (with backend/venv active):
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import base64
import csv
import io
import sys
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel
import requests

PROJECT_ROOT = Path(__file__).resolve().parents[1]
ML_SRC = PROJECT_ROOT / "ml" / "src"
DISH_NUTRITION_CSV = PROJECT_ROOT / "ml" / "nutrition" / "indian_dishes.csv"

if str(ML_SRC) not in sys.path:
    sys.path.insert(0, str(ML_SRC))

from dish_classifier.predict import predict as predict_dish
from nova_classifier.predict import predict_nova

app = FastAPI(title="NutriScan API", version="0.2.0")

OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
HEADERS = {"User-Agent": "NutriScan/0.1 (college-project)"}
NUTRIMENT_KEYS = [
    "energy-kcal_100g",
    "proteins_100g",
    "carbohydrates_100g",
    "sugars_100g",
    "fat_100g",
    "saturated-fat_100g",
    "sodium_100g",
    "fiber_100g",
]


def load_dish_nutrition() -> dict:
    table = {}
    if not DISH_NUTRITION_CSV.exists():
        return table
    with open(DISH_NUTRITION_CSV, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            table[row["FoodName"].strip().lower()] = row
    return table


DISH_TABLE = load_dish_nutrition()


@app.get("/health")
def health_check():
    """Simple endpoint to verify the server is running."""
    return {"status": "ok", "dishes_loaded": len(DISH_TABLE)}


@app.get("/scan/barcode/{barcode}")
def scan_barcode(barcode: str):
    """Look up a packaged snack barcode on Open Food Facts, with ML NOVA fallback."""
    url = OPEN_FOOD_FACTS_URL.format(barcode=barcode.strip())
    try:
        response = requests.get(url, headers=HEADERS, timeout=10)
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to reach Open Food Facts: {exc}",
        ) from exc

    if response.status_code == 404:
        raise HTTPException(status_code=404, detail="Product not found on Open Food Facts")

    if not response.ok:
        raise HTTPException(
            status_code=502,
            detail=f"Open Food Facts returned status {response.status_code}",
        )

    data = response.json()
    if data.get("status") != 1:
        raise HTTPException(status_code=404, detail="Product not found on Open Food Facts")

    product = data["product"]
    raw_nutriments = product.get("nutriments", {})
    nutriments_per_100g = {key: raw_nutriments.get(key) for key in NUTRIMENT_KEYS}

    nova_group = product.get("nova_group")
    nova_source = "open_food_facts"
    nova_confidence = None

    if nova_group is None:
        try:
            nova_input = dict(raw_nutriments)
            nova_input["additives_n"] = product.get("additives_n")
            nova_pred = predict_nova(nova_input, product.get("ingredients_text") or "")
            nova_group = nova_pred["nova_group"]
            nova_confidence = nova_pred["confidence"]
            nova_source = "ml_fallback"
        except Exception:
            nova_source = "unavailable"

    return {
        "barcode": barcode.strip(),
        "product_name": product.get("product_name"),
        "brands": product.get("brands"),
        "quantity": product.get("quantity"),
        "nutriscore_grade": product.get("nutriscore_grade"),
        "nova_group": nova_group,
        "nova_source": nova_source,
        "nova_confidence": nova_confidence,
        "ingredients_text": product.get("ingredients_text"),
        "nutriments_per_100g": nutriments_per_100g,
    }


def _classify_and_build_response(image: Image.Image) -> dict:
    pred = predict_dish(image, top_k=3)
    top_dish = pred["predictions"][0]["dish"]
    top_conf = pred["predictions"][0]["confidence"]

    row = DISH_TABLE.get(top_dish.lower())
    nutriments_per_100g = {}
    if row:
        sodium_mg = float(row["Sodium_mg_100g"])
        nutriments_per_100g = {
            "energy-kcal_100g": float(row["Calories_100g"]),
            "proteins_100g": float(row["Protein_100g"]),
            "carbohydrates_100g": float(row["Carbs_100g"]),
            "sugars_100g": float(row["Sugar_100g"]),
            "fat_100g": float(row["Fat_100g"]),
            "saturated-fat_100g": None,
            "fiber_100g": float(row["Fiber_100g"]),
            "sodium_100g": round(sodium_mg / 1000.0, 4),
        }

    return {
        "barcode": f"dish-{top_dish.replace(' ', '-')}",
        "product_name": top_dish.title(),
        "brands": row["Category"] if row else "Indian Dish",
        "quantity": f"Serving: {row['ServingSize']}" if row else "1 serving",
        "nutriscore_grade": None,
        "nova_group": None,
        "ingredients_text": row["Notes"] if row else None,
        "nutriments_per_100g": nutriments_per_100g,
        "dish_prediction": {
            "top_3": pred["predictions"],
            "confidence": top_conf,
            "is_uncertain": pred["is_uncertain"],
            "source": row["Source"] if row else None,
        },
    }


class DishBase64Request(BaseModel):
    image_base64: str


@app.post("/scan/dish")
async def scan_dish(file: UploadFile = File(...)):
    """Classify an Indian dish photo uploaded as multipart file."""
    contents = await file.read()
    try:
        image = Image.open(io.BytesIO(contents))
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=400, detail="Invalid image file") from exc
    return _classify_and_build_response(image)


@app.post("/scan/dish/base64")
def scan_dish_base64(payload: DishBase64Request):
    """Classify an Indian dish photo sent as base64 JSON from React Native."""
    raw_b64 = payload.image_base64.split(",")[-1]
    try:
        img_bytes = base64.b64decode(raw_b64)
        image = Image.open(io.BytesIO(img_bytes))
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 image") from exc
    return _classify_and_build_response(image)
