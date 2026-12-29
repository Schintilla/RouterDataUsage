# ZTE G5TS Data Tracker - Vodacom 5G

A local Node.js web dashboard and automated scraper designed to monitor bandwidth consumption, check live throttle status, track Fair Usage Policy (FUP) limits, and forecast month-end data usage for the **ZTE G5TS** router on **Vodacom 5G**. Defaults to a 50 Mbps line and a 450 GB monthly FUP cap; the line speed, cap and throttle speed are configurable for other subscriptions.

## Features

* **Live Router Scraping:** Pulls real-time byte volume metrics directly from the ZTE G5TS router interface on demand.
* **Strict Binary Calculation:** Converts raw router bytes using true binary units (`1024³` GiB/TiB) to accurately match ISP FUP quota measurements without decimal inflation.
* **Automatic Startup Throttle Check:** Runs a fast, headless 3-second check against [Fast.com](https://fast.com) on startup to verify whether the line is running normally (~50 Mbps by default) or throttled to 1 Mbps after exceeding the configured cap.
* **Automatic Daily Check:** If the usage history has no entry for today, the dashboard automatically reads the router once after the quick speed test, showing `⏳ Checking today's usage automatically...` while it runs. The header button then reads `🔄 Refresh Live Data`.
* **Current-Month FUP & Daily Budget Tracking:**
  * **Current Monthly Usage:** Displays total usage and notes the configured FUP rule (`Throttled to 1 Mbps after 450 GB` by default).
  * **Current Speed (Quick Test):** Shows the startup Fast.com reading, links directly to `Fast.com`, displays the configured `Subscribed Line Speed` (`50 Mbps` by default), and includes a **🚀 Full Test** shortcut to [Speedtest.net](https://speedtest.net).
  * **Amount Left (full speed):** Calculates remaining full-speed quota before the configured cap (450 GB by default), current-month-only daily average (`Average used daily is X`), and the daily allowance required to stay under cap (or `Cap reached and exceeded` once breached).
  * **Month-End Forecast:** Projects month-end consumption strictly from current-month usage once at least **7 days** of the month have elapsed, warning `⚠️ Will exceed throttle cap` if projected usage exceeds the configured cap.
* **Interactive Multi-View Charts (Chart.js):**
  * **Daily Profile:** Displays a rolling 30-day history (or from the start of logged data), highlighting current calendar month bars in **green** (`#16a34a`) and prior month bars in **blue** (`#2563eb`) against a daily budget line (cap ÷ 30; 15 GB by default), with matching legend entries for both colors.
  * **Weekly Summary:** Tracks the last 6 weeks against a weekly FUP budget (cap × 7 ÷ 30; 105 GB by default).
  * **Monthly Cycle:** Tracks the last 12 monthly billing cycles against the configured monthly cap (450 GB by default).
* **Graceful Shutdown:** Includes a **🛑 Close Application** button to stop the background server cleanly.

## Dashboard Preview

![ZTE G5TS Data Tracker dashboard showing current-month usage, quick speed test, remaining full-speed quota, month-end forecast, and daily/weekly/monthly charts](docs/dashboard-screenshot.png)

## Project Structure

```text
Data Usage.bat              # Windows one-click launcher (run from the repo root)
docs/
└── dashboard-screenshot.png # Screenshot shown in the Dashboard Preview section
PROJECT_HANDOFF.md          # Technical specification & regression guardrails for development
README.md                   # Setup, usage, and feature overview
CHANGELOG.md                # Release history
LICENSE                     # MIT license
router-tracker/
├── server.js               # Express backend, API endpoints, router scraper, speed test & aggregation
├── csvEngine.js            # Reads/writes the usage CSV used by the charts
├── usage_history.csv       # Local usage log (git-ignored; auto-created with headers)
├── subscription.env        # Configurable line speed, FUP cap and throttle speed (committed defaults)
├── login.env.example       # Credential template; copy to login.env (git-ignored)
├── set-router-password.bat # Prompt for a new router password and restart the app
├── set-router-password.ps1 # Secure-input helper used by the batch file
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
Double-click **`Data Usage.bat`** from the repository root (or create a desktop shortcut to it). The script will:
1. Terminate any lingering background `node.exe` processes to prevent port conflicts.
2. Start `server.js` silently in the background.
3. Open `http://localhost:3000` in a maximized Google Chrome tab.

### Option 2: Manual Terminal Start
```bash
cd router-tracker
node server.js
```
Then open your browser and navigate to `http://localhost:3000`.

### Customising Line Speed and FUP Cap

The app ships with a 50 Mbps line, a 450 GB monthly cap and a 1 Mbps post-FUP throttle, but all three are configurable. Edit `router-tracker/subscription.env`:

```env
LINE_SPEED_MBPS=50
FUP_CAP_GB=450
THROTTLE_SPEED_MBPS=1
```

* `LINE_SPEED_MBPS` — subscribed speed shown on the speed card.
* `FUP_CAP_GB` — monthly soft cap in binary GB (`1024³` bytes). Drives the remaining-quota card, the forecast comparison, and the monthly chart threshold.
* `THROTTLE_SPEED_MBPS` — post-FUP speed shown on the usage card.

The daily (cap ÷ 30) and weekly (cap × 7 ÷ 30) chart thresholds are derived from `FUP_CAP_GB` automatically. Restart the app after editing. Real environment variables take precedence over the file if you prefer to set them externally.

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

* **🔄 Read Latest / Refresh Live Data:** Starts as **Read Latest**; after the first scrape (manual, or the automatic daily check performed after the startup speed test) the label changes to **Refresh Live Data**. Triggers an immediate scrape of the ZTE G5TS router and updates all cards and charts.
* **🚀 Full Test:** Opens [Speedtest.net](https://speedtest.net) in a new tab for a full line speed check against your configured line speed (50 Mbps by default).
* **🛑 Close Application:** Safely shuts down the background Node.js server and closes the dashboard window.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the release history.

## License

This project is open-source and available under the [MIT License](LICENSE).
