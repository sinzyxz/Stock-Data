# StockZone web demo

Next.js dashboard for the Stock-Data PostgreSQL database. The dashboard uses read-only API routes to query `price_bars` and `sr_zones`; database credentials are used only by the server and are never sent to the browser.

## Run locally

1. Start the project's PostgreSQL service from the repository root with `docker compose up -d postgres`.
2. Copy `.env.example` to `.env.local` in this folder. Set its PostgreSQL values to match the repository-root `.env` and `docker-compose.yml`.
3. Install and start the web app:

   ```powershell
   cd web
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000`.

The database must already contain `price_bars` and `sr_zones`; run the Python pipeline when you need to ingest or recalculate data. The website does not need an FMP API key to read existing rows. The FMP key is used by pipeline ingestion only.

## Build

```powershell
npm run build
npm start
```

This is a server-rendered Next.js app because the API needs a private connection to PostgreSQL. For public hosting, configure a hosted PostgreSQL database reachable from the web server and add `DATABASE_URL` (or the individual `POSTGRES_*` settings) as server-side environment variables in the host. Use a least-privilege database account with SELECT access to `price_bars` and `sr_zones`; do not use a `NEXT_PUBLIC_` prefix. Set `DB_SSL=true` for hosted PostgreSQL when required by the provider.

Before publishing real rows publicly, confirm the data provider's terms permit displaying them in a public demo. The dashboard labels the values as sample data and not investment advice.
