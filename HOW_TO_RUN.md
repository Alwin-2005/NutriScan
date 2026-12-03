# How to Run NutriScan (Step-by-Step Guide)

This guide covers everything needed to set up and run **NutriScan**—whether you're on a **brand-new Windows PC**, running locally with **Expo Go**, or demoing **offline**.

---

## Part 1: Installing Required Software (New Device Only)

Skip to **Part 2** if you already have these installed.

1. **Git** — [git-scm.com/downloads](https://git-scm.com/downloads) (`git --version`)
2. **Python 3.10+** — [python.org/downloads](https://www.python.org/downloads/) (**Check "Add python.exe to PATH"** during install; verify with `python --version`)
3. **Node.js (LTS)** — [nodejs.org](https://nodejs.org/) (`node --version`, `npm --version`)
4. **VS Code** *(Recommended)* — [code.visualstudio.com](https://code.visualstudio.com/)
5. **Expo Go (on Android)** — Install from Google Play Store. Phone and laptop must be on the same Wi-Fi network.

---

## Part 2: First-Time Project Setup (New Device Only)

Skip to **Part 3** if `backend\venv` and `app\node_modules` already exist.

### 1. Clone the repository
```powershell
git clone <your-repo-url>
cd NutriScan
```

### 2. Set up the Backend (Python virtual environment)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
cd ..
```
*If PowerShell blocks `activate`, run:*
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### 3. Set up the Mobile App (Node dependencies)
```powershell
cd app
npm install
cd ..
```

---

## Part 3: Configure Your Laptop's Wi-Fi IP Address

Your phone needs your laptop's local Wi-Fi IPv4 address to reach FastAPI (`localhost` on the phone points to the phone itself).

1. Run `ipconfig` in PowerShell:
   ```powershell
   ipconfig
   ```
2. Look under **Wireless LAN adapter Wi-Fi** for **IPv4 Address** (e.g. `192.168.1.8`).
3. Open `app\src\config.js` and update `API_BASE` if needed:
   ```js
   export const API_BASE = 'http://192.168.1.8:8000';
   ```

---

## Part 4: Running NutriScan (Every Time)

Open **two** PowerShell windows:

### Terminal 1 — Start the FastAPI Backend
```powershell
cd C:\Users\User\Documents\College\NutriScan\backend
.\venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- Optional check in laptop browser: **http://127.0.0.1:8000/docs**
- Optional check in phone browser: **http://192.168.1.8:8000/health** (should return `{"status":"ok"}`)

### Terminal 2 — Start the Expo Mobile App
```powershell
cd C:\Users\User\Documents\College\NutriScan\app
npx expo start
```
*(Use `npx expo start -c` if you added new screens/files and want to clear Metro cache.)*

### On Your Android Phone
1. Open **Expo Go** → **Scan QR code** → scan the QR code in Terminal 2.
2. Complete **Welcome → Create Account → Permissions** (or tap **Sign In**).
3. Point the camera at a snack barcode (or tap **Enter Nutrition Manually**).

---

## Part 5: Offline Demo & Standalone APK

### Offline Demo Cache
If the backend is unreachable for more than 3.5 seconds, `ScannerScreen` automatically checks `app\src\offlineProducts.js`, which caches 5 tested barcodes:
- `8906010500016` (Balaji Simply Salted)
- `8906010500023` (Balaji Potato Wafers)
- `8901058000290` (Maggi 2-Minute Noodles)
- `8901030535895` (Bru Instant Coffee)
- `3017620422003` (Nutella)

### Building a Standalone Android APK (for demos without laptop/Metro)
```powershell
cd C:\Users\User\Documents\College\NutriScan\app
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
When the cloud build finishes, scan the QR code printed by EAS to download and install the `.apk` on your Android phone.

---

## Part 6: Troubleshooting

| Issue | Fix |
|---|---|
| **Expo Go stuck on "Connecting..."** | Wi-Fi may block device-to-device traffic. Press `Ctrl+C` in Terminal 2 and run `npx expo start --tunnel`. |
| **"Backend Unreachable" (`OfflineScreen`)** | 1. Ensure Terminal 1 is running with `--host 0.0.0.0`.<br>2. Ensure `API_BASE` in `app\src\config.js` matches your `ipconfig` Wi-Fi IPv4.<br>3. Check Windows Firewall isn't blocking Python/port `8000`. |
| **New screens don't appear in Expo Go** | Stop Metro (`Ctrl+C`) and run `npx expo start -c`. |
| **`403 Forbidden` from Open Food Facts** | Ensure `HEADERS = {"User-Agent": "NutriScan/0.1 (college-project)"}` is present in `backend\main.py`. |
