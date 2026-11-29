import { Pool } from "pg";

declare global {
  // Reuse one connection pool during Next.js development hot reloads.
  // eslint-disable-next-line no-var
  var stockZonesPool: Pool | undefined;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  const hasIndividualSettings = Boolean(
    process.env.POSTGRES_DB && process.env.POSTGRES_USER && process.env.POSTGRES_PASSWORD,
  );

  if (!connectionString && !hasIndividualSettings) {
    throw new Error("ตั้งค่า DATABASE_URL หรือ POSTGRES_DB/POSTGRES_USER/POSTGRES_PASSWORD ใน web/.env.local ก่อน");
  }

  return new Pool({
    ...(connectionString
      ? { connectionString }
      : {
          host: process.env.POSTGRES_HOST || "localhost",
          port: Number(process.env.POSTGRES_PORT || 5433),
          database: process.env.POSTGRES_DB,
          user: process.env.POSTGRES_USER,
          password: process.env.POSTGRES_PASSWORD,
        }),
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPool() {
  if (!global.stockZonesPool) global.stockZonesPool = createPool();
  return global.stockZonesPool;
}
