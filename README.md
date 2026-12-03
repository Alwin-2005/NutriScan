# NutriScan 🥗📱

> A mobile app that scans packaged snacks (barcode) and photos of Indian dishes,
> then returns nutrition info and a personalized health score.

## Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native + Expo (`~58.1.0`, Android via Expo Go / APK) |
| Backend | Python + FastAPI + Uvicorn |
| ML | scikit-learn / LightGBM · PyTorch / Keras (Colab) *(planned)* |
| Data | Open Food Facts API v2 + on-device offline demo cache |

## Folder structure

```
NutriScan/
├── app/
│   ├── App.js              # Navigation (Tabs + Stack)
│   ├── app.json            # Expo config (com.nutriscan.app)
│   ├── eas.json            # EAS Build config (preview APK)
│   └── src/
│       ├── config.js       # Backend API_BASE & nutrient keys
│       ├── theme.js        # Vital Clarity design tokens
│       ├── storage.js      # AsyncStorage (history, profile, favorites, auth, grocery)
│       ├── offlineProducts.js # Offline demo snack cache
│       ├── components/     # ScoreRing
│       └── screens/        # 14 screens (Home, Compare, Scan, Result, History, Profile, Auth, etc.)
├── backend/
│   ├── main.py             # FastAPI server (/health, /scan/barcode/{barcode})
│   ├── probe_openfoodfacts.py
│   ├── check_coverage.py   # OFF coverage report generator
│   └── requirements.txt
└── ml/
    ├── notebooks/          # Colab/Jupyter notebooks (Step 5)
    └── data/               # Raw & processed datasets (git-ignored)
```

## Quick start

See **[HOW_TO_RUN.md](HOW_TO_RUN.md)** for full setup on a new Windows PC, and **[PROGRESS.md](PROGRESS.md)** for complete project context.

### Backend
```powershell
cd backend
.\venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### App
```powershell
cd app
npm install
npx expo start
```

## Status

- [x] Step 1 — Dev environment & project skeleton
- [x] Step 2 — Open Food Facts API probing & Indian snack coverage check
- [x] Step 3 — FastAPI backend skeleton & phone-to-backend connection
- [x] Step 4 — Full Vital Clarity mobile UI (Tier 1–3, Auth, Personalization, Offline Demo)
- [ ] Step 5 — ML model training (NOVA classifier + Indian dish recognition in Colab)
- [ ] Step 6 — Connect Dish AI & ML scoring end-to-end
