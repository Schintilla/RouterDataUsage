# Facebook Marketplace QHD Search Notes (Memory)

Purpose: reusable context for future sessions so the agent does not need to re-discover the search flow from scratch.

## Current Search Requirements (Latest)

When searching Facebook Marketplace for the user (unless they ask otherwise), apply these filters:

- **Location focus:** Centurion, Gauteng, South Africa (preferred URL: `https://www.facebook.com/marketplace/centurion-gauteng/search/?query=qhd`)
- **Keyword/feature:** must contain **QHD/WQHD** OR the QHD resolution in pixels (**2560x1440**, any `x`/`×`/spacing separator) in **title or description** (case-insensitive)
- **Size:** **27-inch only** (no smaller or larger sizes). Reject if another size is indicated (e.g. 24", 25", 28", 32", 34", 49") or if size is not clearly 27".
- **Price:** **less than ZAR 4,000** (based on listed price)
- **Item type:** **monitor only** (exclude laptops, desktops/towers, PCs, consoles, bundles, etc.)
- **Exclude terms:** exclude any listing containing **FHD**, **1920**, **1080**, or **Full** (case-insensitive).  
  - Note: this can exclude listings that mention "Full HD" even if they also mention QHD/2K.

## How to Repeat the Search (Fast Path)

1. Use OpenCode browser tools (`skill: browser`).
2. Load this notes file and the latest results storage file(s) (`facebook-marketplace-qhd-search-results-*.md`) before searching. Build a known-listing set from recorded URLs/item IDs.
3. **Check for an existing logged-in Facebook session first:** inspect OpenCode browser tabs for a `facebook.com` tab that appears logged in. If a logged-in session is available, use it. If not logged in (or login modal/blocked view prevents seeing details), **ask the user to log in manually** in the OpenCode browser tab, then continue. Do not request or handle credentials in chat.
4. Open the Marketplace search URL directly (preferred over clicking around):
   - Centurion (worked): `https://www.facebook.com/marketplace/centurion-gauteng/search/?query=qhd`
   - Johannesburg (worked): `https://www.facebook.com/marketplace/johannesburg/search/?query=qhd`
5. If Facebook shows a login/signup modal, click `Close` and continue in logged-out mode only if enough detail is visible; otherwise request manual login.
6. Collect visible listing links/titles from results (scroll to load more as needed).
7. **Deduplicate against storage:** compare each listing URL/ID to the known-listing set.
   - If already in storage: **skip detailed check** (unless the user asks to recheck or the listing appears changed/unclear).
   - If not in storage: open/analyze it.
8. For new/unknown listings, open each candidate and check visible title + description/details text. Apply the **Current Search Requirements** filters above.
9. If a listing meets the other criteria but does not clearly indicate QHD/2560x1440 (or model is ambiguous), do a Google search for the model number/specs before deciding.
10. Add all newly found listings (including close/rejected ones) to the results storage file, with pass/reject reason and evidence. Do not append listing results to this notes file.
11. **Prune stale storage entries (required):** verify every stored listing is still live by opening its item page. **Remove** entries that show as **sold** or are **no longer available / removed** from Marketplace.
    - A listing that merely fails to appear in the current search results is **not** automatically stale (ranking/radius varies) — only remove it if its item page is sold or unavailable.
    - Record the pruning outcome (removed count + which entries) in the latest results file.
12. In feedback, explicitly report:
    - whether a logged-in session was already available or manual login was needed
    - how many listings were already known/skipped
    - **any new listings since the last search** (and which passed/failed)
    - current passing matches

## Login / Security Notes

- **Do not ask for or use the user's Facebook password in chat.** Sharing credentials is a security risk.
- Logging in manually (by the user) in the OpenCode browser tab is preferred if descriptions are hidden.
- Login may trigger Facebook security checks (CAPTCHA / 2FA / suspicious-login checkpoint), so manual login is better than automated credential entry.
- Only send Facebook messages when the user explicitly confirms the recipient/listing and the exact message text.

## Important Caveats / Lessons

- **Location slug behavior:** `.../marketplace/centurion/search/?query=qhd` redirected to a generic category search (lost Centurion). `.../marketplace/centurion-gauteng/search/?query=qhd` kept Centurion selected.
- **Radius/ranking variation:** Even with Centurion selected, results may include nearby Gauteng/Pretoria-area listings. Logged-in view may show a radius label (e.g. "Centurion · 10 km") and different ordering/results than logged-out view.
- **Logged-out limitation:** Full listing descriptions were often not exposed/readable in page text while logged out. Logged-in view exposed more description/detail text on listing pages.
- **Ephemeral browser refs/tab IDs:** Snapshot refs (`@e...`) and tab IDs are temporary; always get fresh ones.
- **Duplicate listings:** Same item can appear more than once.
- **"Full HD" exclusion side effect:** The exclusion term `Full` will reject listings that mention "Full HD" in the description, even when the product is actually QHD.
- **Price boundary:** "Less than ZAR 4,000" means ZAR 3,999 or below; ZAR 4,000 does not qualify.

## Results Storage

- Keep per-run findings (matches + close/rejected listings) in separate files in this folder, e.g.:
  - `facebook-marketplace-qhd-search-results-YYYY-MM-DD.md`
- Before each run, read the latest results file(s) and skip detailed checks for already-recorded listing URLs/IDs.
- When new listings are found, add them to the results storage (include a dated recheck/update note).
- **Prune stale entries (required):** at each check, open each stored listing and remove any that are **sold** or **no longer available/removed**. Keep live listings that simply did not surface in the current search.
- Include for each entry: title, price, location, URL, model number (if shown), QHD/resolution evidence, and pass/reject reason.

## Suggested Prompt for Future Sessions

"Read `facebook-marketplace-qhd-search-notes.md` and the latest `facebook-marketplace-qhd-search-results-*.md` first. Use OpenCode browser tools to check for an existing logged-in Facebook tab; if not logged in, ask me to log in manually. Then open the requested SA Marketplace search URL (default Centurion: https://www.facebook.com/marketplace/centurion-gauteng/search/?query=qhd). Collect listings, skip detailed checks for URLs already in storage, and only analyze new listings. Apply the latest filters: QHD/WQHD or 2560x1440 in title or description; 27-inch only; price < ZAR 4000; monitor only (no laptop/desktop/bundle); exclude any listing containing FHD/1920/1080/Full. If a candidate is unclear but has a model number, do a Google search for specs. Save any new/rejected candidates to the dated results file and report which listings are new since last search."