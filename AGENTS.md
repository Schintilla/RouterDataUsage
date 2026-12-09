# RouterDataUsage — Project Instructions

## Continuity

- `PROJECT_HANDOFF.md` is the authoritative specification. It is auto-loaded by
  `opencode.json` (`instructions`) so every fresh session starts from the docs,
  not from prior chat history.
- Treat files and git state as the source of truth. Re-read
  `PROJECT_HANDOFF.md` before non-trivial changes and after any context reset.
- After changing behavior or UI wording, update both `README.md` and
  `PROJECT_HANDOFF.md` in the same commit as the code.

## Layout

- App root: `router-tracker/`
- Backend / scraper / API: `router-tracker/server.js`
- UI, calculations, charts: `router-tracker/views/dashboard.ejs`

## Verify

```powershell
cd router-tracker
node server.js
```

Then open `http://localhost:3000`. Router-dependent checks (scrape, speed
test) require local access to the ZTE G5TS router and may not work off-network.

## Guardrails

Follow Section 6, "Regression Guardrails," in `PROJECT_HANDOFF.md`:
no top warning banner, aligned card values, 3-second speed-test cap, the
7-day forecast gate, and current-month-only math.
