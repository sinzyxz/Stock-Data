# Stock Zones Public Demo: Design

## Intent

Build a local, read-only learning dashboard for exploring closing prices and support/resistance zones produced by the Stock-Data pipeline. The app uses actual project database rows and is for personal learning; it is not a public data redistribution service.

## Goals

- Build the web application with Next.js App Router and TypeScript in a `web/` directory alongside the existing Python pipeline.
- Use a black and bright-green visual direction inspired by Dime, with original product naming and styling.
- Let visitors choose a stock and one of the stored timeframes: `D`, `W`, `M`, `3M`, `6M`, or `12M`.
- Show the latest completed close, its date, the nearest support zone, and nearest resistance zone as numeric cards.
- Draw closing prices as a line chart with support/resistance price bands. Do not draw OHLC/candlestick bars.
- Show the available support and resistance levels with range, distance, touches, timeframes, and volume indicators.
- Show that the data is for personal learning and that analysis is not investment advice.
- Read real data from the project PostgreSQL database through server-side Next.js route handlers; never expose database credentials to the browser.

## Non-goals

- No live FMP requests from the web app.
- No login, trading, portfolio management, alerts, user data, intraday bars, or financial advice.
- No changes to the Python ingestion/analysis pipeline as part of the web interface work.
- No public deployment or redistribution of FMP-derived rows.

## Data and architecture

The Python project remains the source of calculated data. The Next.js server connects to the existing PostgreSQL `price_bars` and `sr_zones` tables using server-only environment variables and exposes read-only API routes for the dashboard. The browser never receives database credentials. Local development connects to the project's Docker PostgreSQL. An FMP API key is only needed by the Python pipeline when fetching new provider data, not for the web app to read existing database rows. Keep the app local for personal learning unless a separate data agreement expressly permits public display.

The dashboard starts on AMD and includes a stock selector. The selected timeframe controls the closing-price series. The three summary cards show latest close/date, nearest support, and nearest resistance. The chart draws a close-price line with translucent horizontal zone bands. Below the chart, separate support and resistance lists show all available zones. The screen is responsive and supports loading, empty-database, and database-unavailable states.

## Approaches

1. **Next.js App Router + TypeScript with server-side PostgreSQL queries — selected.** The project database remains the source of truth and the web API reads it directly without exposing credentials to the browser. Public hosting requires PostgreSQL to be reachable from the server runtime and must use server-side secrets.
2. **Next.js with a database-exported snapshot.** This can be deployed as static files but data updates only after regeneration, so it does not meet the user's preference for direct database use.
3. **React/Vite + separate FastAPI service.** This keeps Python in the serving layer but introduces another service and API contract; it has similar deployment and database exposure needs.

## Constraints and builder decisions

- Preserve the existing schema semantics and supported timeframes; do not imply intraday support.
- Use read-only SQL queries from server-only Next.js routes; never expose database credentials to the browser.
- Public visitors use the prepared project database; they do not supply credentials or cause provider API calls.
- Use the user's selected real historical data from the project database; do not fabricate the price series or derived zones.
- Hosting provider is left to the builder for local development. Public deployment is a later action and is not included in this implementation phase.
- Mark the interface for personal learning; do not include `.env`, FMP keys, or developer database credentials.
- Do not deploy or redistribute FMP-derived rows publicly without explicit permission in the applicable data agreement.

## Remaining work

- Scaffold the local Next.js application, wire server-side PostgreSQL access, build the dashboard and responsive styling, and document local configuration without publishing credentials.
