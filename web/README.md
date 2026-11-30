# StockZone สำหรับเรียนรู้ส่วนตัว

Next.js dashboard for the Stock-Data PostgreSQL database. The dashboard uses read-only API routes to query `price_bars` and `sr_zones`; database credentials are used only by the server and are never sent to the browser.

## Run locally

1. From the repository root (the folder containing `docker-compose.yml`), start PostgreSQL:

   ```powershell
   docker compose up -d postgres
   ```

2. From the `web` folder, copy `.env.example` to `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Set the PostgreSQL values to match the repository-root `.env` and `docker-compose.yml`; the web app uses the same database but reads its own environment file.
3. Install dependencies and start the web app from `web`:

   ```powershell
   cd web
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000`.

The database must already contain `price_bars` and `sr_zones`. To populate them, configure the repository-root `.env` with an FMP API key and run the Python pipeline from `src`; the website does not need that key to read existing rows. It displays completed price bars and the most recently calculated zones from PostgreSQL. The line chart is close-price history, not a candlestick chart.

## Build

```powershell
cd web
npm run build
npm start
```

This is a server-rendered Next.js app because the API needs a private connection to PostgreSQL. Keep it bound to localhost for personal use. If you choose a private server later, restrict access and keep `DATABASE_URL` (or the individual `POSTGRES_*` settings) in server-side environment variables. Use a least-privilege database account with SELECT access to `price_bars` and `sr_zones`; do not use a `NEXT_PUBLIC_` prefix. Set `DB_SSL=true` when required by the database provider.

The app displays actual database rows for personal learning; it does not redistribute or bundle FMP data. Do not make the site public unless your data-provider agreement explicitly permits public display.
