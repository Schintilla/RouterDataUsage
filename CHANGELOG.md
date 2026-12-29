# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-29

### Added

- Automatic daily check on dashboard open: after the startup quick speed test, if the usage history has no entry for today the router is scraped automatically, showing `⏳ Checking today's usage automatically...` while it runs and switching the header button to `🔄 Refresh Live Data`.

## [1.1.1] - 2026-12-24

### Changed

- Forecast status now reads `⚠️ Throttle cap exceeded` instead of `⚠️ Will exceed throttle cap` when zero quota remains.
- Header scrape button starts as `🔄 Read Latest` and changes to `🔄 Refresh Live Data` after its first click.
- Daily chart threshold label (`Daily FUP Budget`) is positioned near the start of the month instead of the end.
- Speed test button relabelled from `🚀 Speed Test` to `🚀 Full Test`.

## [1.1.0] - 2026-12-18

### Added

- `router-tracker/subscription.env` with `LINE_SPEED_MBPS`, `FUP_CAP_GB` and `THROTTLE_SPEED_MBPS`. The usage card, speed card, remaining quota, forecast and chart thresholds now follow the configured subscription instead of hardcoded values.
- MIT `LICENSE` file.

### Changed

- Daily and weekly FUP chart thresholds are derived from `FUP_CAP_GB` (`cap / 30` and `cap * 7 / 30`) rather than fixed at 15 GB and 105 GB.
- Consolidated the Windows launcher into a single root `Data Usage.bat`.
- Updated `README.md` and `PROJECT_HANDOFF.md`: corrected file maps and setup instructions, and documented how to customise the line speed and FUP cap.

### Removed

- Duplicate launchers `router-tracker/Data Usage.bat` and `router-tracker/launch.bat`.

## [1.0.0] - 2026-12-18

First stable release.

### Added

- Live ZTE G5TS scraping with Puppeteer, structured error codes (`auth_failed`, `unreachable`, `parse_failed`, `config_missing`) and a masked-input password update script.
- Fast.com startup throttle check capped at 3 seconds with a live-value fallback.
- Four summary cards: current monthly usage, quick speed test, remaining full-speed quota and a current-month-only month-end forecast gated to day 7+.
- Chart.js daily, weekly and monthly views with FUP budget threshold lines and current/prior month colour coding.
- Binary (`1024³`) size conversion throughout.
- Git-ignored `login.env` with a committed example template, plus a git-ignored usage CSV that is auto-created with headers on first run.
- Dashboard screenshot, Windows one-click launcher, graceful shutdown button and full setup documentation.
- Planned generic router-profile / first-run setup roadmap in `PROJECT_HANDOFF.md` Section 7.

[Unreleased]: https://github.com/Schintilla/RouterDataUsage/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/Schintilla/RouterDataUsage/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/Schintilla/RouterDataUsage/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Schintilla/RouterDataUsage/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Schintilla/RouterDataUsage/releases/tag/v1.0.0
