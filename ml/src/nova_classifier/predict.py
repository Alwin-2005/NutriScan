"""
predict.py
----------
Standalone NOVA processing-level inference module for FastAPI integration.
Supplementary fallback when Open Food Facts does not provide nova_group.
"""

from pathlib import Path
import joblib
import pandas as pd

ML_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = ML_ROOT / "artifacts" / "nova_classifier" / "models" / "nova_classifier.joblib"

_PIPE = None


def _load_model():
    global _PIPE
    if _PIPE is None:
        _PIPE = joblib.load(MODEL_PATH)
    return _PIPE


def predict_nova(nutrition_data: dict, ingredients: str = "") -> dict:
    """
    Predict NOVA group (1-4) from per-100g nutrition_data and ingredients string.
    Returns predicted NOVA group, confidence, uncertainty flag, and missing-input warnings.
    """
    pipe = _load_model()
    ingr = (ingredients or "").strip()

    mapping = {
        "energy_kcal": nutrition_data.get("energy-kcal_100g", nutrition_data.get("energy_kcal")),
        "fat": nutrition_data.get("fat_100g", nutrition_data.get("fat")),
        "saturated_fat": nutrition_data.get("saturated-fat_100g", nutrition_data.get("saturated_fat")),
        "carbohydrates": nutrition_data.get("carbohydrates_100g", nutrition_data.get("carbohydrates")),
        "sugars": nutrition_data.get("sugars_100g", nutrition_data.get("sugars")),
        "proteins": nutrition_data.get("proteins_100g", nutrition_data.get("proteins")),
        "fiber": nutrition_data.get("fiber_100g", nutrition_data.get("fiber")),
        "sodium": nutrition_data.get("sodium_100g", nutrition_data.get("sodium")),
        "additives_n": nutrition_data.get("additives_n"),
        "ingredient_count": len([x for x in ingr.split(",") if x.strip()]) if ingr else 0,
        "ingredients_text": ingr,
    }

    warnings = [k for k, v in mapping.items() if v is None and k != "ingredients_text"]
    if not ingr:
        warnings.append("ingredients_text")

    df = pd.DataFrame([mapping])
    probs = pipe.predict_proba(df)[0]
    classes = list(pipe.classes_)
    best_idx = int(probs.argmax())
    pred_nova = int(classes[best_idx])
    conf = round(float(probs[best_idx]), 4)

    return {
        "nova_group": pred_nova,
        "confidence": conf,
        "is_uncertain": conf < 0.60,
        "missing_inputs": warnings,
    }
