# NutriScan ML — Local Training, Evaluation & FastAPI Integration

All ML pipelines run **100% locally** on Windows 11 using **Python 3.12** and **AMD ROCm 7.2.1** (`AMD Radeon RX 9060 XT`, 15.92 GB VRAM), completely separate from `backend/venv`.

---

## 1. Environment Setup

```powershell
cd C:\Users\User\Documents\College\NutriScan\ml
.\.venv\Scripts\activate
```

*(Note: In PyTorch `2.9.1+rocm7.2.1` on Windows, `torch.backends.cudnn.enabled = False` is set in training scripts to bypass MIOpen's runtime `hiprtc` BatchNorm compilation.)*

---

## 2. Workstream A — Indian Dish Classifier (`src/dish_classifier/`)

- **Dataset:** 24 common Indian dish classes from Khana (`26,605` deduplicated images: `18,623` train / `3,991` val / `3,991` test).
- **Models Compared (224×224, 2-stage transfer learning):**
  - `efficientnet_b0_224`: Best val macro-F1 = **0.9455** (`27.74 min`) — **Selected**
  - `mobilenet_v3_large_224`: Best val macro-F1 = **0.9389** (`19.03 min`)
- **Test Set Evaluation (`n = 3,991`):**
  - **Top-1 Accuracy:** `95.34%` · **Top-3:** `98.95%` · **Top-5:** `99.50%`
  - **Macro-F1:** `0.9542` · **ECE:** `0.0989`
  - **Uncertainty threshold (`0.50`):** Accepts `94.8%` of predictions at `97.59%` accuracy.
- **ONNX Export:**
  - `artifacts/dish_classifier/exports/food_classifier.onnx` (`15.40 MB`, `3.35 ms/image` on CPU, max diff vs PyTorch `5.97e-05`).
- **Known Limitations:** Trained on curated web/menu images from Khana; real phone photos with mixed thalis or dim lighting may have lower confidence.

### Commands
```powershell
python scripts/inspect_khana.py
python scripts/prepare_khana.py
python src/dish_classifier/dataset.py
python src/dish_classifier/train.py --arch efficientnet_b0
python src/dish_classifier/evaluate.py
python src/dish_classifier/export_onnx.py
```

---

## 3. Workstream B — Indian Dish Nutrition Table (`nutrition/`)

- [indian_dishes.csv](nutrition/indian_dishes.csv) — Per-100g and per-serving nutrition for all 24 classes.
- [source_notes.md](nutrition/source_notes.md) — Sources (`IFCT 2017`, `INDB`, `USDA FDC`) and recipe variance notes.

---

## 4. Workstream C — NOVA Processing-Level Classifier (`src/nova_classifier/`)

- **Dataset:** `261` unique Indian products from `in.openfoodfacts.org` (`NOVA 1: 21`, `2: 13`, `3: 36`, `4: 191`).
- **Model Comparison (test `n = 66`):**
  - `majority_baseline`: `72.7%` acc, `0.2105` macro-F1
  - `logistic_regression`: **`86.4%` acc, `0.6989` macro-F1, `0.8821` weighted-F1** — **Selected**
  - `random_forest`: `86.4%` acc, `0.6834` macro-F1, `0.8782` weighted-F1
- **Known Limitations:** Small sample size for `NOVA 2` (`13` items) and `NOVA 1` (`21` items); use strictly as a supplementary fallback when Open Food Facts does not provide `nova_group`.

---

## 5. FastAPI Integration Guide (Ready for Step 6)

1. **Dish Recognition Endpoint (`POST /scan/dish`):**
   - Load `ml/src/dish_classifier/predict.py` (`onnxruntime`, `numpy`, `Pillow` — no PyTorch needed in `backend/venv`).
   - Call `predict(pil_image)` → returns top-3 `{dish, confidence}` + `is_uncertain`.
   - Look up the top predicted dish in `ml/nutrition/indian_dishes.csv` for calories, protein, carbs, fat, fiber, sugar, and sodium.
2. **NOVA Fallback (`GET /scan/barcode/{barcode}`):**
   - If Open Food Facts returns `nova_group is None`, call `predict_nova(nutriments, ingredients_text)` from `ml/src/nova_classifier/predict.py`.
