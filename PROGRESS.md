# NutriScan — Project Progress & Agent Handoff Context

> **Purpose:** This document captures the complete project context, architecture, decisions, completed steps, and next steps so any AI agent or developer can pick up NutriScan seamlessly.

---

## 1. Project Overview

**NutriScan** is a solo college minor project: a mobile app that scans **packaged snacks (barcode)** and **photos of Indian dishes**, then returns nutrition information and a **personalized health score** using machine learning.

### Tech Stack
| Layer | Technology |
|---|---|
| **Mobile App** | React Native with Expo (`expo` `~58.1.0`, `react-native` `0.88.1`, `expo-camera`) tested on Android via **Expo Go** |
| **Backend** | Python (`3.15.2`) + FastAPI (`0.165.0`) + Uvicorn (`0.55.0`) |
| **ML (Planned)** | `scikit-learn` / `LightGBM` for processing-level classification (Nova group); PyTorch or Keras transfer learning (trained in Google Colab) for Indian dish recognition |
| **Data Source** | Open Food Facts API v2 + custom Indian dish nutrition table |

### Developer Profile & Working Preferences
- **OS:** Windows (PowerShell)
- **Background:** Comfortable with React, Python, basic NumPy/Pandas, and basic Docker. New to training ML models and building React Native apps. Working alone.
- **Preferred Workflow:**
  - Go **one small step at a time**; provide exact Windows PowerShell commands and wait for output before moving on.
  - Explain briefly what each command/code block does.
  - Diagnose errors from actual output—do not guess.
  - Do not add unrequested features, extra libraries, or unnecessary boilerplate.

---

## 2. Current Folder & File Structure

```text
NutriScan/
├── .gitignore                      # Ignores venv, node_modules, .expo, ML models, large datasets, .env
├── README.md                       # Project overview & quick-start
├── PROGRESS.md                     # This handoff & progress log
├── HOW_TO_RUN.md                   # Step-by-step setup & run guide for a new device
├── app/                            # Expo React Native app (blank JS template)
│   ├── App.js                      # Live barcode scanner UI connected to FastAPI
│   ├── package.json                # expo ~58.1.0, expo-camera, react 19.3.0, react-native 0.88.1
│   └── ...                         # Standard Expo files & node_modules/ (git-ignored)
├── backend/                        # FastAPI server
│   ├── main.py                     # FastAPI app: GET /health, GET /scan/barcode/{barcode}
│   ├── probe_openfoodfacts.py      # CLI utility to inspect Open Food Facts JSON for a barcode
│   ├── requirements.txt            # Frozen Python dependencies
│   └── venv/                       # Python 3.15.2 virtual environment (git-ignored)
└── ml/
    ├── notebooks/                  # (Empty) Colab/Jupyter notebooks to be added in Step 5
    └── data/                       # (Empty, git-ignored) Datasets & nutrition tables
```

---

## 3. Progress Log (Completed Steps)

### ✅ Step 1 — Dev Environment & Project Skeleton
- Verified **Node.js `v24.12.0`**, **Git `2.52.0`**, **VS Code `1.148.0`**, and **Python `3.15.2`**.
- Created `backend/`, `app/`, `ml/notebooks/`, and `ml/data/`.
- Initialized Git (`chore: initial project skeleton`, commit `a7776f0`) with `.gitignore` and `README.md`.
- Created Python virtual environment at `backend/venv/`.
- Set up Expo Go on Android, Google (Colab/Drive), and Hugging Face accounts.

### ✅ Step 2 — Open Food Facts API Probing
- Created `backend/probe_openfoodfacts.py` using `requests`.
- **Key API Finding #1 (`403 Forbidden`):** Open Food Facts blocks default `python-requests` `User-Agent` headers. Always send a custom header: `User-Agent: NutriScan/0.1 (college-project)`.
- **Key API Finding #2 (Data Gaps in Indian Products):**
  - Some barcodes return `404` / `status: 0` (e.g., `8901058000013` not found) → UI and backend must handle missing products cleanly.
  - **Parle Hide & Seek:** Found (`Nutri-Score E`, `Nova 4`), but `fiber_100g` was `MISSING` → ML/backend must handle missing nutriments gracefully (`None` / imputation).
  - **Balaji Wafers Simply Salted (`8906010500016`):** Found (`Nutri-Score D`, `Nova 3`), all 8 target nutriments present (`energy-kcal_100g`, `proteins_100g`, `carbohydrates_100g`, `sugars_100g`, `fat_100g`, `saturated-fat_100g`, `sodium_100g`, `fiber_100g`) plus `ingredients_text`.

### ✅ Step 3 — FastAPI Backend Skeleton
- Installed `fastapi==0.165.0`, `uvicorn==0.55.0`, `requests==2.34.2` in `backend/venv/` and froze `backend/requirements.txt`.
- Built `backend/main.py` with:
  - `GET /health` → `{"status": "ok"}`
  - `GET /scan/barcode/{barcode}` → Queries Open Food Facts v2 API, returns `404` if not found, `502` on upstream failure, or structured product + `nutriments_per_100g` JSON.
- Verified live via Swagger UI (`/docs`), `/health`, and `/scan/barcode/8906010500016` (`200 OK`).

### ✅ Step 4 — Expo App Skeleton & Barcode Scanner
- Scaffolded `app/` using `npx create-expo-app@latest . --template blank`.
- Installed `expo-camera` via `npx expo install expo-camera` (compatible with Expo SDK `~58.1.0`).
- Implemented live barcode scanning in `app/App.js` using `CameraView`, `useCameraPermissions`, and `onBarcodeScanned` (scanning `ean13`, `ean8`, `upc_a`, `upc_e`).
- Connected `app/App.js` to the local FastAPI backend via the laptop's Wi-Fi IP (`API_BASE = 'http://192.168.1.8:8000'`) with Uvicorn bound to `--host 0.0.0.0`.
- Verified end-to-end on Android via Expo Go: camera scans barcode → sends HTTP request over Wi-Fi → FastAPI queries Open Food Facts → returns `200` nutrition card or `404` "Product not found" message to the phone UI.

---

## 4. What Remains (Next Steps)

### 🔜 Step 5 — Machine Learning & Dish Nutrition Table (`ml/`) *(Next Up)*
1. **Processing-Level Classifier (`scikit-learn` / `LightGBM`):**
   - Train a model to predict processing level (Nova group 1–4) from nutrition & ingredient features.
   - Export the trained model artifact for the FastAPI backend.
2. **Indian Dish Recognition & Nutrition Table:**
   - Create a structured Indian dish nutrition lookup table in `ml/`.
   - Set up a Google Colab notebook (PyTorch or Keras transfer learning) to classify Indian dish photos.

### ⏳ Step 6 — End-to-End Integration
- Add dish photo capture/upload in `app/App.js` and an image prediction endpoint in `backend/main.py`.
- Implement the **personalized health score** calculation combining nutrition, processing level, and user profile/preferences.
- Polish UI and run full end-to-end testing on Android.

---

## 5. Important Technical Gotchas for Future Agents
- **Wi-Fi IP in `app/App.js`:** `API_BASE` is currently hardcoded to `http://192.168.1.8:8000`. If the user switches Wi-Fi networks or devices, they must update `API_BASE` with their current IPv4 address (`ipconfig`) and run Uvicorn with `--host 0.0.0.0`.
- **Open Food Facts `User-Agent`:** Never remove the `User-Agent` header from `backend/main.py` or `backend/probe_openfoodfacts.py`, or Open Food Facts will return `403 Forbidden`.
- **Git State:** Only `.gitignore` and `README.md` have been committed so far (`a7776f0`). `backend/main.py`, `backend/probe_openfoodfacts.py`, `backend/requirements.txt`, `app/`, `PROGRESS.md`, and `HOW_TO_RUN.md` are currently untracked/uncommitted.
