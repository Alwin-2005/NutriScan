# NutriScan — Project Progress & Agent Handoff Context

> **Purpose:** This document captures the complete project context, architecture, decisions, completed steps, and next steps so any AI agent or developer can pick up NutriScan seamlessly.

---

## 1. Project Overview

**NutriScan** is a solo college minor project: a mobile app that scans **packaged snacks (barcode)** and **photos of Indian dishes**, then returns nutrition information and a **personalized health score** using machine learning.

### Tech Stack
| Layer | Technology |
|---|---|
| **Mobile App** | React Native with Expo (`expo` `~58.1.0`, `react` `19.3.0`, `react-native` `0.88.1`, `expo-camera`, `react-native-svg`, `@react-navigation/*`, `@react-native-async-storage/async-storage`, `@expo/vector-icons`) |
| **Backend** | Python (`3.15.2`) + FastAPI (`0.165.0`) + Uvicorn (`0.55.0`) + Requests (`2.34.2`) |
| **ML (Planned)** | `scikit-learn` / `LightGBM` for processing-level classification (Nova group); PyTorch or Keras transfer learning (trained in Google Colab) for Indian dish recognition |
| **Data Source** | Open Food Facts API v2 + on-device offline demo cache + planned Indian dish nutrition table |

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
├── .gitignore
├── README.md
├── PROGRESS.md
├── HOW_TO_RUN.md
├── app/
│   ├── App.js                              # Root Stack + 5-Tab Bottom Navigator
│   ├── app.json                            # Expo config (package: com.nutriscan.app)
│   ├── eas.json                            # EAS Build config (preview -> APK)
│   ├── package.json
│   └── src/
│       ├── config.js                       # API_BASE ('http://192.168.1.8:8000') & NUTRIENT_FIELDS
│       ├── theme.js                        # Vital Clarity colors & border radii
│       ├── storage.js                      # AsyncStorage (history, profile, favorites, auth, settings, grocery) + personalized scoring
│       ├── offlineProducts.js              # On-device demo cache (5 tested barcodes)
│       ├── components/
│       │   └── ScoreRing.js                # SVG circular 0–100 score ring
│       └── screens/
│           ├── HomeScreen.js               # Nutrition Quality Index, AI Lens CTA, Recent Scans
│           ├── CompareScreen.js            # Side-by-side snack comparison tab
│           ├── ScannerScreen.js            # Dual Barcode / Dish AI toggle, 3.5s timeout + offline cache fallback
│           ├── HistoryScreen.js            # All Scans | Saved Foods segmented toggle + search
│           ├── ProfileScreen.js            # Health Profile Summary, stats, preferences, Sign Out
│           ├── ResultScreen.js             # ScoreRing, Nutri-Score A–E, NOVA, allergen alerts, favorites, grocery add
│           ├── NotFoundScreen.js           # Product Not Found + pre-filled manual nutrition entry
│           ├── OfflineScreen.js            # Backend unreachable screen with Wi-Fi tips & manual fallback
│           ├── HealthGoalsScreen.js        # 5 primary health goals (Blood Sugar, Weight, Heart, Clean, Protein)
│           ├── AllergiesScreen.js          # Strict allergens chips + Ingredient Blacklist switches
│           ├── SettingsScreen.js           # Scanner haptics/sound/auto-scan + local data actions
│           ├── GroceryListScreen.js        # Checkable grocery list
│           ├── WelcomeScreen.js            # Onboarding Step 1
│           ├── SignInScreen.js             # Local sign-in
│           ├── CreateAccountScreen.js      # Local account creation + dietary focus
│           ├── ForgotPasswordScreen.js     # Password reset request
│           ├── ResetPasswordScreen.js      # 6-digit code & new password
│           └── PermissionsScreen.js        # Camera permission request & alert toggles
├── backend/
│   ├── main.py                             # FastAPI: GET /health, GET /scan/barcode/{barcode}
│   ├── probe_openfoodfacts.py              # CLI single-barcode OFF inspector
│   ├── check_coverage.py                   # Batch OFF coverage script -> coverage_report.csv
│   ├── requirements.txt
│   └── venv/                               # Python 3.15.2 venv (git-ignored)
└── ml/
    ├── notebooks/                          # (Empty) Colab/Jupyter notebooks to be added in Step 5
    └── data/                               # (Empty, git-ignored) Datasets & nutrition tables
```

---

## 3. Progress Log (Completed Steps)

### ✅ Step 1 — Dev Environment & Project Skeleton
- Verified Node.js `v24.12.0`, Git `2.52.0`, VS Code `1.148.0`, Python `3.15.2`.
- Created `backend/venv/`, `.gitignore`, `README.md`, and initialized Git.

### ✅ Step 2 — Open Food Facts API Probing & Coverage Check
- Built `backend/probe_openfoodfacts.py` and `backend/check_coverage.py`.
- **Key API Finding #1 (`403 Forbidden`):** OFF blocks default `python-requests` `User-Agent`. Always send `User-Agent: NutriScan/0.1 (college-project)`.
- **Key API Finding #2 (Indian Snack Coverage Report):**
  - Tested 5 barcodes (`3017620422003` Nutella, `8906010500016` Balaji Simply Salted, `8906010500023` Potato Wafers, `8901058000290` Maggi, `8901030535895` Bru Instant Coffee).
  - **Found on OFF:** `5/5 (100.0%)`
  - **Complete core nutrition (8 fields):** `2/5 (40.0%)` (and only `1/4 = 25%` on the 4 Indian products; Maggi & Bru had `0/8` macros).
  - **Has NOVA group & ingredients:** `5/5 (100.0%)`.
  - **Conclusion:** Manual-entry fallback is a **main path**, not a rare edge case.

### ✅ Step 3 — FastAPI Backend Skeleton & Phone Connection
- Installed `fastapi`, `uvicorn`, `requests` in `backend/venv/` and froze `backend/requirements.txt`.
- Built `GET /health` and `GET /scan/barcode/{barcode}` in `backend/main.py`.
- Verified phone-to-laptop connectivity over Wi-Fi (`uvicorn main:app --host 0.0.0.0 --port 8000 --reload`).

### ✅ Step 4 — Full Vital Clarity Mobile UI, Personalization & Offline Demo
- Implemented all screens from the **Vital Clarity** Stitch designs:
  - **Tier 1 (Core):** Home Dashboard, Dual Scanner, Product Details (`ScoreRing`, Nutri-Score `A–E`, NOVA), Not Found + Manual Entry, Searchable History.
  - **Tier 2 (Personalization):** Profile, Health Goals, Allergies & Ingredient Blacklist (`No Palm Oil`, `No Artificial Sweeteners`, `No Added Sugar`) — wired dynamically into `computeHealthScore()` and `findIngredientAlerts()`.
  - **Tier 3 + Auth:** Compare tab, Saved Foods / Favorites toggle, Grocery List, Settings & Privacy, Offline Error state, and full Onboarding/Auth flow (`Welcome`, `SignIn`, `CreateAccount`, `ForgotPassword`, `ResetPassword`, `Permissions`).
- Added `app/src/offlineProducts.js` with a 3.5-second `AbortController` timeout fallback in `ScannerScreen.js` so demo barcodes work even without the backend.
- Configured `app/app.json` (`com.nutriscan.app`) and `app/eas.json` (`preview` APK profile) and authenticated `eas login`.

---

## 4. What Remains (Next Steps)

### ✅ Step 5 — Local Machine Learning & Dish Nutrition Table (`ml/`)
- **Environment (`ml/.venv`):** Python `3.12.10` + `torch 2.9.1+rocm7.2.1` + `torchvision 0.24.1+rocm7.2.1` running locally on **AMD Radeon RX 9060 XT (15.92 GB VRAM)** (`torch.backends.cudnn.enabled = False` for Windows BatchNorm compatibility).
- **Workstream A (Indian Dish Classifier):**
  - Audited Khana (`131,819` valid images across `80` classes, `0` corrupt in valid folders), selected **24 common Indian dish classes**, removed `613` exact SHA-256 duplicates → `26,605` images (`18,623` train / `3,991` val / `3,991` test).
  - Compared `efficientnet_b0_224` (`val_f1 = 0.9455`) vs `mobilenet_v3_large_224` (`val_f1 = 0.9389`).
  - Test evaluation (`n = 3,991`): **95.34% Top-1**, **98.95% Top-3**, **0.9542 Macro-F1**, **ECE 0.0989**.
  - Exported `ml/artifacts/dish_classifier/exports/food_classifier.onnx` (`15.40 MB`, `3.35 ms/image` CPU, max diff `5.97e-05`) + standalone `predict.py`.
- **Workstream B (Nutrition Table):** Created `ml/nutrition/indian_dishes.csv` and `ml/nutrition/source_notes.md` for all 24 classes.
- **Workstream C (NOVA Classifier):** Fetched `261` unique Indian products from Open Food Facts, compared Majority Baseline (`0.2105` F1), Random Forest (`0.6834` F1), and Logistic Regression (**`0.6989` Macro-F1, `86.4%` acc**), and exported `nova_classifier.joblib` + `predict.py`.

### ⏳ Step 6 — End-to-End ML Integration & Standalone APK
- Add `POST /scan/dish` and NOVA fallback to `backend/main.py` (following `ml/README.md`).
- Connect dish photo capture/upload in `ScannerScreen.js`.
- Run `eas build -p android --profile preview` to generate the final standalone `.apk` for demo.

---

## 5. Important Technical Gotchas for Future Agents
- **Wi-Fi IP in `app/src/config.js`:** `API_BASE` is set to `http://192.168.1.8:8000`. Update this if the laptop's Wi-Fi IPv4 changes (`ipconfig`), and always run Uvicorn with `--host 0.0.0.0`.
- **Open Food Facts `User-Agent`:** Keep `User-Agent: NutriScan/0.1 (college-project)` in `backend/main.py` and scripts to avoid `403 Forbidden`.
- **Local vs Cloud APK Build on Windows:** `eas build --local` does not support Windows, and Java/Android Studio are not currently installed on this machine—use `eas build -p android --profile preview` for cloud APK builds.
