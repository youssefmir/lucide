# 03: Watch data: summary file, watch screen, hidden member picker

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

## What to build

- **Summary script** `scripts/build-watch-summary.ts` (`npm run data`).
  - It reads the Thryve daily files in `data/thryve/`. The README explains how to get them from the release `thryve-data`.
  - It writes `server/data/watch-summary.json`, which is committed. For each of the 1,000 members: id, sex, age band, data source, days with data, weekly mean steps and weekly mean sleep (minutes) over 2025, mean daily steps over the member's last 90 days of data, and the latest VO2max if there is one.
  - Keep Thryve's data type IDs in the code (1000 Steps, 2000 SleepDuration, 3030 VO2max), so the live Thryve API can replace the file later.
- **Server routes**: `GET /api/members` (id, sex, age band, source) and `GET /api/members/:id` (the full summary).
- **Watch screen** (`src/screens/watch/`):
  - the member card: "Connected to your watch via Thryve";
  - weekly steps over the year, with two reference lines: 3,826 steps a day ("25 % lower dementia risk") and 9,826 ("51 % lower"), both written as associations from del Pozo Cruz, JAMA Neurology 2022 (`docs/FACTS.md`, section 4);
  - the member's average, and the `inactivity` lever: orange below 3,826, green from 3,826, labelled "optimal" from 9,826;
  - sleep per week as a smaller chart, labelled "side signal, not one of the 14 levers": sleeping 6 hours or less at 50 or 60 is associated with a 22 % to 37 % higher risk (Sabia 2021, FACTS section 5).
- **Members**: the signed-in member (`useAuth()`): Marc Dubois (U0211) and Claire Moreau (U0875) are the demo members (`src/members.ts`). Show names in the UI, never ids. The hidden picker opens with `?member=U0123` in the URL, or with a long press on the member card (a searchable list of the 1,000).

## Acceptance

- With U0211 the `inactivity` lever turns orange. With U0948 it turns green.
- A unit test covers the summary computation on a small fixture.
- `watch-summary.json` stays under about 1 MB.

## Notes

- Load the `dataviz` skill before drawing the charts. Use hand-written SVG; Pulsar's sparkline can help (`src/ui/index.tsx:232-297`).
- Small print on the screen: "Synthetic watch data from Thryve."

## Comments

**28 November 2026, done.** Merged into main from `issue-03-watch-data`; tests and build pass. `npm run data` rebuilds `server/data/watch-summary.json` from `data/thryve/` (or `$THRYVE_DIR`).

- The lever reads the mean of the last 90 days. U0211: 3,003 steps a day, orange (his 2025 mean is 3,372; the screen shows both). U0875: 3,120, orange, with 42 % of nights at 6 hours or less.
- VO2max is in the summary but not on screen: FACTS has nothing to interpret it with.
- Some U0875 weeks have very short nights in the raw data; the chart shows them as they are.
- To fix: on load, AuthContext switches the check-up to the account's member, which wipes a check-up opened with `?member=`. The watch section works around it; the real fix belongs in AuthContext.
