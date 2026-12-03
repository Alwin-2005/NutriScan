"""
predict.py
----------
Standalone ONNX dish classifier inference module for FastAPI integration.
Uses only onnxruntime, numpy, and Pillow (no PyTorch required).
"""

import json
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image

ML_ROOT = Path(__file__).resolve().parents[2]
EXPORT_DIR = ML_ROOT / "artifacts" / "dish_classifier" / "exports"

_SESSION = None
_CLASSES = None
_PREP_CFG = None


def _load_assets():
    global _SESSION, _CLASSES, _PREP_CFG
    if _SESSION is None:
        _SESSION = ort.InferenceSession(
            str(EXPORT_DIR / "food_classifier.onnx"),
            providers=["CPUExecutionProvider"],
        )
        _CLASSES = json.loads((EXPORT_DIR / "class_names.json").read_text(encoding="utf-8"))
        _PREP_CFG = json.loads((EXPORT_DIR / "preprocessing_config.json").read_text(encoding="utf-8"))


def _preprocess(image: Image.Image) -> np.ndarray:
    size = _PREP_CFG["image_size"]
    resize_size = _PREP_CFG["resize_size"]
    mean = np.array(_PREP_CFG["mean"], dtype=np.float32).reshape(1, 1, 3)
    std = np.array(_PREP_CFG["std"], dtype=np.float32).reshape(1, 1, 3)

    if image.mode in ("P", "RGBA", "LA"):
        image = image.convert("RGBA")
    img = image.convert("RGB")

    # Resize shortest side to resize_size, then center crop to size x size
    w, h = img.size
    scale = resize_size / min(w, h)
    img = img.resize((int(round(w * scale)), int(round(h * scale))), Image.BILINEAR)
    nw, nh = img.size
    left = (nw - size) // 2
    top = (nh - size) // 2
    img = img.crop((left, top, left + size, top + size))

    arr = np.asarray(img, dtype=np.float32) / 255.0
    arr = (arr - mean) / std
    arr = np.transpose(arr, (2, 0, 1))[None, ...]  # (1, 3, H, W)
    return arr.astype(np.float32)


def _softmax(logits: np.ndarray) -> np.ndarray:
    e = np.exp(logits - np.max(logits))
    return e / e.sum()


def predict(image: Image.Image, top_k: int = 3) -> dict:
    """Return top-k predicted Indian dishes and uncertainty flag."""
    _load_assets()
    inp = _preprocess(image)
    logits = _SESSION.run(["logits"], {"image": inp})[0][0]
    probs = _softmax(logits)

    top_idx = np.argsort(probs)[::-1][:top_k]
    predictions = [
        {"dish": _CLASSES[int(i)], "confidence": round(float(probs[int(i)]), 4)}
        for i in top_idx
    ]
    is_uncertain = predictions[0]["confidence"] < _PREP_CFG["uncertainty_threshold"]
    return {
        "predictions": predictions,
        "is_uncertain": bool(is_uncertain),
    }
