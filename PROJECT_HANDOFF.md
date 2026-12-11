# Project Technical Specification & Handoff: ZTE G5TS Data Tracker - Vodacom 5G

## 1. System Overview & Purpose
A local Node.js/Express + EJS web application with Puppeteer automation for monitoring **Vodacom 5G** data usage on a **ZTE G5TS** router.
- **Subscribed Line Speed:** `50 Mbps`
- **Monthly FUP Soft Cap:** `450 GB` (binary GiB, `1024³` bytes)
- **Post-FUP Throttle Policy:** `Throttled to 1 Mbps after 450 GB`
- **Local Repository:** `C:\Users\cyber\source\repos\RouterDataUsage`
- **Remote Repository:** [github.com/Schintilla/RouterDataUsage](https://github.com/Schintilla/RouterDataUsage)
- **Credentials:** `router-tracker/login.env` is local-only and git-ignored; `login.env.example` documents the required keys. Never commit real credentials or re-add `login.env` to git. Use `set-router-password.bat` to update the password locally (masked input) and optionally restart the app.
- **Session Continuity:** Launch OpenCode from the repo root. `AGENTS.md` plus the `instructions` entry in `opencode.json` auto-load this file, so resume from the markdown and git state rather than chat history.

---

## 2. Architecture & File Map
```text
router-tracker/
├── server.js               # Express server, ZTE router scraper, /api/speedtest, CSV aggregation
├── launch.bat              # Kills stale node.exe, starts server.js hidden, opens Chrome
├── views/
│   └── dashboard.ejs       # Single-page EJS frontend (CSS, 4 summary cards, Chart.js bar charts)
└── public/
    └── js/
        ├── chart.js
        └── chartjs-plugin-annotation.js
```

---

## 3. Backend API Endpoints (`server.js`)

### `GET /`
Renders `views/dashboard.ejs`.

### `GET /api/usage`
Returns aggregated usage JSON consumed by `fetchData()` in `views/dashboard.ejs`:
- `latestRaw`: `{ total_bytes: Number, date: String }` — latest cumulative byte counter from router/CSV.
- `daily`: Array of `{ date: "DD-MMM", usageGB: Number }` — rolling 30-day daily increments (protects against mid-month/same-day router counter resets).
- `weekly`: Array of `{ label: String, usageGB: Number }` — last 6 weekly totals.
- `monthly`: Array of `{ label: String, usageGB: Number }` — last 12 monthly cycle totals.
- `predictionGB`: Number — backend fallback projection.

### `GET /api/scrape-now`
Triggers Puppeteer to log into the ZTE G5TS router interface, scrape current cumulative bytes, append/update the CSV log, and return `{ success: Boolean, message?: String, code?: String }`.
- On success: `{ success: true, message: "Scrape successful!", data }`.
- On failure: `{ success: false, code, message }` with HTTP `401` for `auth_failed`, `500` for `config_missing`, otherwise `502`.
- Error codes: `auth_failed` (password rejected — login form still visible after submit), `unreachable` (router not reachable), `parse_failed` (logged in but the Data Usage link/value was not found), `config_missing` (`ROUTER_PASSWORD` unset), `unknown`.
- The dashboard converts `auth_failed` into an actionable alert pointing at `router-tracker/login.env` and `set-router-password.bat`.

### `GET /api/speedtest`
Headless Puppeteer check against `https://fast.com` designed strictly as a **fast throttle indicator** (1 Mbps vs. unthrottled):
- Navigates to `https://fast.com` (`domcontentloaded`, 10s timeout).
- Waits up to `5000 ms` for `#speed-value` to become `> 0`.
- Waits a maximum of **`3000 ms`** (`3 seconds`) for `#speed-value.succeeded`.
- **Fallback behavior:** If `succeeded` does not appear within 3 seconds, catches the timeout silently and reads whatever live value is currently displayed in `#speed-value` and `#speed-units`.
- Returns `{ success: true, speed: "<val> <unit>" }` (or `{ success: false, speed: "Unavailable" }` on error).

### `POST /api/shutdown`
Gracefully terminates the Node.js server process (`process.exit(0)`) after returning `{ success: true }`.

---

## 4. Core Calculation Rules (`views/dashboard.ejs`)

1. **Strict Binary Conversion (`formatSize`):**
   - `1 GB = 1024 * 1024 * 1024` bytes (`1,073,741,824`).
   - Values `>= 1024 GB` format as `(gbValue / 1024).toFixed(2) + " TB"`; otherwise `gbValue.toFixed(2) + " GB"`.
2. **Current-Month Isolation:**
   - Filters `processedData.daily` by matching `item.date.endsWith('-' + currentMonthAbbr)` (using 3-letter English month abbreviations `"Jan"`–`"Dec"`).
   - Sums `usageGB` for the active month (`currentMonthDailySumGB`), falling back to `currentReadingGB` if `currentMonthDailySumGB === 0`.
   - `daysElapsed = Math.max(1, now.getDate())` — on Day 1 of the month, `avgDailyCurrentMonthGB` equals Day 1's exact usage.
   - `daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1)`.
3. **7-Day Minimum Forecast Gate:**
   - When `daysElapsed < 7`, the **Month-End Forecast** card displays `Pending...`, `Day X of 7 minimum required`, and `⏳ Forecast available from Day 7` with a slate (`#64748b`) left border.
   - From Day 7 onward (`daysElapsed >= 7`), computes `predictedCurrentMonthGB = avgDailyCurrentMonthGB * daysInMonth`.

---

## 5. UI Layout, Card Wording & Chart Rules (`views/dashboard.ejs`)

### Header
- Title (`<h1>`): **`ZTE G5TS Data Tracker - Vodacom 5G`**
- Buttons (top right): `🔄 Refresh Live Data` and `🛑 Close Application` (no Speed Test button in header; no top alert banner).

### Top Metric Grid (4 Cards — Large Values Aligned Horizontally)
1. **Card 1 (`#actualCard`):**
   - Title: `Current Monthly Usage`
   - Large Value: `X.XX GB`
   - Subtext 1: `Last updated: <date>`
   - Subtext 2: `Throttled to 1 Mbps after 450 GB`
2. **Card 2 (`#speedCard`):**
   - Title: `Current Speed (Quick Test)`
   - Large Value: `Testing...` -> `<X> Mbps` (populated automatically on load via `runStartupSpeedTest()`)
   - Subtext 1 (placed **below** large value so all 4 large numbers align): `<a href="https://fast.com" target="_blank">Fast.com</a>`
   - Subtext 2: `Subscribed Line Speed: <strong>50 Mbps</strong>`
   - Action Button: `🚀 Speed Test` (opens `https://speedtest.net` in a new tab)
3. **Card 3 (`#remainingCard`):**
   - Title: `Amount Left (full speed)`
   - Large Value: `X.XX GB` (or `0.00 GB` when `<= 0`)
   - Subtext when `remainingDataGB > 0` (green border `#16a34a`):
     - Line 1: `Average used daily is <strong>X.XX GB</strong>`
     - Line 2: `Usage to be less than <strong>Y.YY GB</strong>`
   - Subtext when `remainingDataGB <= 0` (red border `#ef4444`):
     - Line 1: `Average used daily is <strong>X.XX GB</strong>`
     - Line 2: `<strong>Cap reached and exceeded</strong>`
4. **Card 4 (`#forecastCard`):**
   - Title: `Month-End Forecast`
   - Large Value: `Pending...` (Days 1–6) or `X.XX GB` (Day 7+)
   - Basis Line: `Based on X.XX GB/day over <daysElapsed> days`
   - Status Line: `⚠️ Will exceed throttle cap` (red border `#ef4444` when `> 450 GB`) or `✅ On track to stay within cap` (green border `#16a34a`).

### Charts (`Chart.js` + `chartjs-plugin-annotation`)
- **Daily Profile (`daily`):** Bars matching the active month (`dateLabel.endsWith('-' + currentMonthAbbr)`) render in **green (`#16a34a`)**; prior month bars render in **blue (`#2563eb`)**. The legend shows both series: `Current Month (GB)` in green and `Prior Month (GB)` in blue. Red threshold line at `15.0 GB` (`Daily FUP Budget`).
- **Weekly Summary (`weekly`):** Green bars (`#16a34a`), red threshold line at `105.0 GB` (`Weekly FUP Budget`).
- **Monthly Cycle (`monthly`):** Purple bars (`#7c3aed`), red threshold line at `450.0 GB` (`Monthly FUP Ceiling`).

---

## 6. Regression Guardrails for Future Modifications
When editing `views/dashboard.ejs` or `server.js` in future sessions, preserve the following invariants:
1. **No top warning banner:** Do not re-add `#quotaAlert` or any top-of-page breach banner.
2. **Card Alignment:** Keep the `Fast.com` link *below* `#currentSpeedDisplay` inside `#speedCard` so all four `.card-value` elements sit at the exact same vertical offset.
3. **Array Indexing Safety:** Prefer `.at(index)` over bracket indexing (`arr[0]`) in pasted code snippets where markdown/clipboard stripping could drop brackets.
4. **3-Second Speed Test Cap:** Keep the `#speed-value.succeeded` wait at `3000 ms` with `.catch(() => {})` fallback so startup speed checks never stall or return `"Unavailable"` when throttled at 1 Mbps.
5. **Current-Month Math:** Do not revert `avgDailyCurrentMonthGB` or `Month-End Forecast` back to raw cumulative router bytes without isolating the active month and enforcing the `daysElapsed >= 7` forecast rule.
