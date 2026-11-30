# StockZone Personal Learning Dashboard Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a local read-only stock zones dashboard for personal learning using real project database rows through server-side PostgreSQL queries.

**Architecture:** Next.js Route Handlers read the existing PostgreSQL tables through server-side, read-only queries. The browser calls those handlers and never receives database credentials; the Python pipeline remains the source of prices and calculated zones.

**Tech Stack:** Next.js App Router, TypeScript, PostgreSQL, `pg`, CSS.

**Spec:** `docs/superpowers/specs/2026-11-29-stock-zones-web-demo-design.md`

## Global Constraints

- Preserve the existing schema semantics and supported timeframes: `D`, `W`, `M`, `3M`, `6M`, `12M`.
- The browser has no database credentials and no FMP access; PostgreSQL credentials stay server-side.
- Display actual historical data from the project database; do not fabricate data.
- Mark the data as personal learning material and the analysis as not investment advice.
- Do not deploy or redistribute FMP-derived rows publicly without explicit permission in the applicable data agreement.

## Review Focus

- Empty database or unavailable database: show a useful status, not a blank dashboard.
- Missing symbol/timeframe: selector and chart remain usable with available data.
- Sparse chart history: render without division-by-zero or misleading interpolated values.
- Null/zero-volume zone attributes: display safely and avoid false high-volume labels.
- Large price/zone ranges: chart bands remain within the plot and labels stay readable.

---

### Task 1: Add server-side PostgreSQL access

**Files:**
- Create: `web/lib/db.ts`
- Create: `web/app/api/stocks/route.ts`
- Create: `web/app/api/stocks/[symbol]/route.ts`
- Create: `web/.env.example`

**Interfaces:**
- Reads `price_bars` and `sr_zones`, using only parameterized SELECT queries.
- `GET /api/stocks` returns symbols available in `price_bars`.
- `GET /api/stocks/[symbol]?timeframe=D` returns bounded completed bars, latest daily close, and all current zones for that symbol.

- [ ] Read server-only `DATABASE_URL` or `POSTGRES_*` variables; never print credentials or use `NEXT_PUBLIC_` names.
- [ ] Use parameterized SELECT queries and deterministic ordering; bound chart history per timeframe.
- [ ] Return an actionable service-unavailable error when PostgreSQL/tables are unavailable.
- [ ] Document that FMP API key is needed only for pipeline ingestion; a public deployment needs a reachable PostgreSQL host and server-only credentials.

### Task 2: Scaffold the Next.js application

**Files:**
- Create: `web/package.json`, `web/next.config.ts`, `web/tsconfig.json`, `web/app/layout.tsx`, `web/app/page.tsx`, `web/app/globals.css`
- Modify: `.gitignore`

**Interfaces:**
- `npm run dev` starts local development; `npm run build` creates the Next.js server application.
- The frontend calls the API routes and defines TypeScript types for bars and zones.

- [ ] Configure build scripts and ignore web build artifacts.
- [ ] Build responsive dashboard layout matching the approved black/green mockup.
- [ ] Add useful database-unavailable and empty-database states.

### Task 3: Implement stock, timeframe, cards, chart, and zone lists

**Files:**
- Create/Modify: `web/app/page.tsx`, `web/app/components/StockDashboard.tsx`, `web/app/components/CloseLineChart.tsx`, `web/app/components/ZoneList.tsx`, `web/app/types.ts`
- Modify: `web/app/globals.css`

**Interfaces:**
- Stock selector shows symbols in the database; timeframe selector supports only stored timeframes.
- Summary cards show latest daily close/date and nearest support/resistance.
- Close chart draws a closing-price line and horizontal translucent support/resistance bands; no candlesticks.
- Zone lists show all available historical support/resistance zones, price range, distance, touches, timeframe, and volume flags.

- [ ] Calculate chart bounds and nearest zones safely when series/zones are empty or sparse.
- [ ] Keep all past zones available in lists, while charting only visible/in-range bands for legibility.
- [ ] Make controls keyboard accessible and layout usable on narrow screens.
- [ ] Include sample-data and not-investment-advice labels.

### Task 4: Document local use, refresh, and public data boundary

**Files:**
- Modify: `README.md`
- Create: `web/README.md`

- [ ] Document local database setup, frontend install/run/build steps, and server-only DB configuration for a hosted deployment.
- [ ] Clarify that external deployment requires checking source-data terms.
- [ ] Verify no `.env`, credential, or database endpoint is included in tracked web files or browser bundles.

### Task 5: Build verification and review

**Files:**
- Review all changes and API responses from the local project database.

- [ ] Run `npm run build` from `web/` and resolve build errors.
- [ ] Run `git diff --check` and inspect changed files for secrets and accidental pipeline/log edits.
- [ ] Confirm the UI communicates empty database and request-in-progress states clearly.
