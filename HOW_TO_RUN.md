# How to Run NutriScan (Step-by-Step Guide)

This guide covers everything needed to set up and run **NutriScan**—whether you're starting on a **brand-new Windows PC** or running it on your **existing machine**.

---

## Part 1: Installing Required Software (New Device Only)

Skip to **Part 2** if you already have these installed.

1. **Git**
   - Download from [https://git-scm.com/downloads](https://git-scm.com/downloads) and run the installer with default options.
   - Verify: `git --version`

2. **Python 3.10+** (tested on Python 3.15.2)
   - Download from [https://www.python.org/downloads/](https://www.python.org/downloads/).
   - **Important:** On the first installer screen, check **"Add python.exe to PATH"** before clicking **Install Now**.
   - Open a **new** PowerShell window and verify: `python --version`

3. **Node.js (LTS)** (tested on v24.12.0)
   - Download the **LTS** installer from [https://nodejs.org/](https://nodejs.org/).
   - Verify: `node --version` and `npm --version`

4. **VS Code** *(Recommended editor)*
   - Download from [https://code.visualstudio.com/](https://code.visualstudio.com/).

5. **Expo Go (on your Android phone)**
   - Install **Expo Go** from the Google Play Store.
   - Your phone and laptop **must be on the same Wi-Fi network**.

---

## Part 2: First-Time Project Setup (New Device Only)

Skip to **Part 3** if `backend\venv` and `app\node_modules` already exist on your machine.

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
*If PowerShell blocks `activate` with an execution policy error, run:*
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```
*Then re-run `.\venv\Scripts\activate`.*

### 3. Set up the Mobile App (Node dependencies)
```powershell
cd app
npm install
cd ..
```

---

## Part 3: Configure Your Laptop's Wi-Fi IP Address

Your phone needs your laptop's local Wi-Fi IP address to talk to the FastAPI backend (`localhost` on the phone points to the phone itself, not your laptop).

1. Run `ipconfig` in PowerShell:
   ```powershell
   ipconfig
   ```
2. Look under **Wireless LAN adapter Wi-Fi** for **IPv4 Address** (for example: `192.168.1.8`).
3. Open `app\App.js` and check line 12:
   ```js
   const API_BASE = 'http://192.168.1.8:8000';
   ```
   Update the IP address if your laptop's Wi-Fi IPv4 address is different.

---

## Part 4: Running NutriScan (Every Time)

You need **two** PowerShell windows open at the same time.

### Terminal 1 — Start the FastAPI Backend
```powershell
cd C:\Users\User\Documents\College\NutriScan\backend
.\venv\Scripts\activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- `--host 0.0.0.0` allows your phone on the same Wi-Fi to reach the backend.
- You should see: `Uvicorn running on http://0.0.0.0:8000`.
- *(Optional)* Test the backend in your laptop browser at **http://127.0.0.1:8000/docs**.

### Terminal 2 — Start the Expo Mobile App
```powershell
cd C:\Users\User\Documents\College\NutriScan\app
npx expo start
```
- A QR code will appear in PowerShell.

### On Your Android Phone
1. Open **Expo Go**.
2. Tap **Scan QR code** and scan the QR code in Terminal 2.
3. Allow **Camera** permission when prompted.
4. Point the camera at any packaged snack barcode!

---

## Part 5: Troubleshooting

| Issue | Fix |
|---|---|
| **Expo Go stuck on "Connecting..."** | Your Wi-Fi may block device-to-device traffic. Press `Ctrl+C` in Terminal 2 and run `npx expo start --tunnel`. |
| **"Could not reach backend" on phone** | 1. Ensure Terminal 1 is running with `--host 0.0.0.0`.<br>2. Ensure `API_BASE` in `app/App.js` matches your current `ipconfig` Wi-Fi IPv4.<br>3. Check Windows Firewall isn't blocking Python/port `8000` on Private networks. |
| **"Product not found on Open Food Facts"** | The barcode isn't in Open Food Facts' database yet (common for some regional Indian snacks). Try another packet (e.g. Balaji Simply Salted `8906010500016`). |
| **`403 Forbidden` from Open Food Facts** | Ensure `HEADERS = {"User-Agent": "NutriScan/0.1 (college-project)"}` is present in `backend/main.py`. |
