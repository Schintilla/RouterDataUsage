# ZTE G5TS Data Tracker - Vodacom 5G

A local Node.js web dashboard and automated scraper designed to monitor bandwidth consumption, check live throttle status, track Fair Usage Policy (FUP) limits, and forecast month-end data usage for the **ZTE G5TS** router on **Vodacom 5G** (50 Mbps subscribed line speed, 450 GB monthly FUP cap).

## Features

* **Live Router Scraping:** Pulls real-time byte volume metrics directly from the ZTE G5TS router interface on demand.
* **Strict Binary Calculation:** Converts raw router bytes using true binary units (`1024³` GiB/TiB) to accurately match ISP FUP quota measurements without decimal inflation.
* **Automatic Startup Throttle Check:** Runs a fast, headless 3-second check against [Fast.com](https://fast.com) on startup to verify whether the line is running normally (~50 Mbps) or throttled to 1 Mbps after exceeding 450 GB.
* **Current-Month FUP & Daily Budget Tracking:**
  * **Current Monthly Usage:** Displays total usage and notes the FUP rule (`Throttled to 1 Mbps after 450 GB`).
  * **Current Speed (Quick Test):** Shows the startup Fast.com reading, links directly to `Fast.com`, displays `Subscribed Line Speed: 50 Mbps`, and includes a **🚀 Speed Test** shortcut to [Speedtest.net](https://speedtest.net).
  * **Amount Left (full speed):** Calculates remaining full-speed quota before 450 GB, current-month-only daily average (`Average used daily is X`), and the daily allowance required to stay under cap (or `Cap reached and exceeded` once breached).
  * **Month-End Forecast:** Projects month-end consumption strictly from current-month usage once at least **7 days** of the month have elapsed, warning `⚠️ Will exceed throttle cap` if projected usage exceeds 450 GB.
* **Interactive Multi-View Charts (Chart.js):**
  * **Daily Profile:** Displays a rolling 30-day history (or from the start of logged data), highlighting current calendar month bars in **green** (`#16a34a`) and prior month bars in **blue** (`#2563eb`) against a 15 GB daily budget line, with matching legend entries for both colors.
  * **Weekly Summary:** Tracks the last 6 weeks against a 105 GB weekly FUP budget.
  * **Monthly Cycle:** Tracks the last 12 monthly billing cycles against the 450 GB ceiling.
* **Graceful Shutdown:** Includes a **🛑 Close Application** button to stop the background server cleanly.

## Dashboard Preview

![ZTE G5TS Data Tracker dashboard showing current-month usage, quick speed test, remaining full-speed quota, month-end forecast, and daily/weekly/monthly charts](docs/dashboard-screenshot.png)

## Project Structure

```text
router-tracker/
├── server.js               # Express backend, API endpoints, router scraper, speed test & aggregation
├── csvEngine.js            # Reads/writes the usage CSV used by the charts
├── usage_history.csv       # Local usage log (git-ignored; auto-created with headers)
├── launch.bat              # Windows batch launcher (clears stale Node processes & opens Chrome)
├── login.env.example       # Credential template; copy to login.env (git-ignored)
├── set-router-password.bat # Prompt for a new router password and restart the app
├── set-router-password.ps1 # Secure-input helper used by the batch file
├── PROJECT_HANDOFF.md      # Technical specification & regression guardrails for development
├── README.md               # Setup, usage, and feature overview
├── views/
│   └── dashboard.ejs       # Frontend UI, metric cards, and Chart.js visualizations
└── public/
    └── js/
        ├── chart.js
        └── chartjs-plugin-annotation.js
```

## Prerequisites

* [Node.js](https://nodejs.org) (v16 or higher recommended)
* Google Chrome (for the automated Windows launcher and Puppeteer headless checks)
* Local network access to your **ZTE G5TS** router

## Installation & Setup (Windows — same ZTE G5TS router)

This repository is preconfigured for a **password-only ZTE G5TS** login on your local network. (Support for other routers is planned — see Section 7 of `PROJECT_HANDOFF.md`.)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Schintilla/RouterDataUsage.git
   cd RouterDataUsage
   ```

2. **Install dependencies** (`package.json` lives inside `router-tracker`):
   ```bash
   cd router-tracker
   npm install
   cd ..
   ```

3. **Configure your router credentials:**
   ```powershell
   Copy-Item router-tracker\login.env.example router-tracker\login.env
   ```
   Edit `router-tracker\login.env` and set `ROUTER_IP` (the ZTE gateway address, usually `192.168.0.1`) and `ROUTER_PASSWORD`. `login.env` is git-ignored, so your password stays on your PC. Use `router-tracker\set-router-password.bat` later if the password changes.

## Usage

### Option 1: Windows One-Click Launcher
From the repository root, double-click **`Data Usage.bat`** (or create a desktop shortcut to it). From inside `router-tracker`, double-click **`launch.bat`** instead. The script will:
1. Terminate any lingering background `node.exe` processes to prevent port conflicts.
2. Start `server.js` silently in the background.
3. Open `http://localhost:3000` in a maximized Google Chrome tab.

### Option 2: Manual Terminal Start
```bash
cd router-tracker
node server.js
```
Then open your browser and navigate to `http://localhost:3000`.

### Changing the Router Password

The ZTE G5TS uses password-only login. If the password changes, the dashboard detects the rejected login and tells you to update it.

1. Double-click `router-tracker/set-router-password.bat`.
2. Enter the new password (input is masked).
3. Choose whether to restart the tracker immediately.

The batch file updates `ROUTER_PASSWORD` in `router-tracker/login.env` without touching the other settings. You can also edit `login.env` manually, then restart the app — the file is read once at startup.

## Where Usage Data Is Saved

* Live scrapes append/update **`router-tracker/usage_history.csv`**. The path is resolved next to `csvEngine.js`, so it works no matter which directory you launch from.
* Columns: `date`, `bytes_downloaded`, `bytes_uploaded`, `total_bytes`, `week_num`, `month_num`. The daily, weekly and monthly charts are built from this file.
* The CSV is **git-ignored**, so your usage stays on your PC and is not shared through the repo. The app creates it with headers automatically on first run, so everyone starts with a clean history. Keep the file to retain chart history, and don't edit it while the server is running.
* You can open the CSV in Excel for a spreadsheet view of the logged data.

## Dashboard Controls

* **🔄 Refresh Live Data:** Triggers an immediate scrape of the ZTE G5TS router and updates all cards and charts.
* **🚀 Speed Test:** Opens [Speedtest.net](https://speedtest.net) in a new tab for a full line speed check against the 50 Mbps subscribed plan.
* **🛑 Close Application:** Safely shuts down the background Node.js server and closes the dashboard window.

## License

This project is open-source and available under the [MIT License](LICENSE).
