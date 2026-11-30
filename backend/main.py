"""
main.py
-------
NutriScan FastAPI backend skeleton.

Run locally (with venv active):
    uvicorn main:app --reload
"""

from fastapi import FastAPI, HTTPException
import requests

app = FastAPI(title="NutriScan API", version="0.1.0")

OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
HEADERS = {
    "User-Agent": "NutriScan/0.1 (college-project)"
}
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


@app.get("/health")
def health_check():
    """Simple endpoint to verify the server is running."""
    return {"status": "ok"}


@app.get("/scan/barcode/{barcode}")
def scan_barcode(barcode: str):
    """Look up a packaged snack barcode on Open Food Facts."""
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
    nutriments_per_100g = {
        key: raw_nutriments.get(key) for key in NUTRIMENT_KEYS
    }

    return {
        "barcode": barcode.strip(),
        "product_name": product.get("product_name"),
        "brands": product.get("brands"),
        "quantity": product.get("quantity"),
        "nutriscore_grade": product.get("nutriscore_grade"),
        "nova_group": product.get("nova_group"),
        "ingredients_text": product.get("ingredients_text"),
        "nutriments_per_100g": nutriments_per_100g,
    }
