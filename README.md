# NutriScan 🥗📱

> A mobile app that scans packaged snacks (barcode) and photos of Indian dishes,
> then returns nutrition info and a personalised health score.

## Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native + Expo (Android via Expo Go) |
| Backend | Python + FastAPI |
| ML | scikit-learn / LightGBM · PyTorch / Keras (Colab) |
| Data | Open Food Facts API |

## Folder structure

```
nutriscan/
├── app/        # Expo React Native mobile app
├── backend/    # FastAPI server + REST endpoints
└── ml/
    ├── notebooks/  # Jupyter / Colab notebooks for training
    └── data/       # Raw and processed datasets (git-ignored)
```

## Quick start

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

### App
```bash
cd app
npx create-expo-app .
npx expo start
```

## Status

- [ ] Step 1 — Dev environment & project skeleton
- [ ] Step 2 — Open Food Facts API integration
- [ ] Step 3 — FastAPI backend skeleton
- [ ] Step 4 — Expo app skeleton + barcode scanner
- [ ] Step 5 — ML model training (Colab)
- [ ] Step 6 — Connect everything end-to-end
