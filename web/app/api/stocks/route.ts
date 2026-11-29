import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getPool().query(`
      SELECT symbol, MAX(ts) FILTER (WHERE timeframe = 'D' AND is_complete) AS latest_date
      FROM price_bars
      GROUP BY symbol
      HAVING COUNT(*) FILTER (WHERE timeframe = 'D' AND is_complete) > 0
      ORDER BY symbol
    `);
    return NextResponse.json({ symbols: result.rows });
  } catch (error) {
    console.error("Stock list query failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(
      { error: "เชื่อมต่อฐานข้อมูลไม่ได้ ตรวจสอบ PostgreSQL และค่าตั้งค่าใน web/.env.local" },
      { status: 503 },
    );
  }
}
