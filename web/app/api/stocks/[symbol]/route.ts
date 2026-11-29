import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { TIMEFRAMES, type Timeframe } from "@/lib/data";

export const dynamic = "force-dynamic";

const HISTORY_LIMIT: Record<Timeframe, number> = {
  D: 365,
  W: 260,
  M: 120,
  "3M": 60,
  "6M": 40,
  "12M": 30,
};

type RouteContext = { params: Promise<{ symbol: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { symbol: rawSymbol } = await context.params;
  const symbol = rawSymbol.toUpperCase();
  const timeframe = request.nextUrl.searchParams.get("timeframe") || "D";

  if (!/^[A-Z0-9.-]{1,20}$/.test(symbol)) {
    return NextResponse.json({ error: "รหัสหุ้นไม่ถูกต้อง" }, { status: 400 });
  }
  if (!TIMEFRAMES.includes(timeframe as Timeframe)) {
    return NextResponse.json({ error: "ช่วงเวลาไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [barsResult, latestResult, zonesResult] = await Promise.all([
      pool.query(
        `SELECT to_char(ts::date, 'YYYY-MM-DD') AS ts, close FROM price_bars
         WHERE symbol = $1 AND timeframe = $2 AND is_complete AND close IS NOT NULL
         ORDER BY ts DESC LIMIT $3`,
        [symbol, timeframe, HISTORY_LIMIT[timeframe as Timeframe]],
      ),
      pool.query(
        `SELECT latest_bar.display_date AS ts, latest_bar.close,
           CASE WHEN previous_bar.close IS NULL OR previous_bar.close = 0 THEN NULL
                ELSE (latest_bar.close - previous_bar.close) / previous_bar.close * 100 END AS change_pct
         FROM (
           SELECT ts, to_char(ts::date, 'YYYY-MM-DD') AS display_date, close FROM price_bars
           WHERE symbol = $1 AND timeframe = 'D' AND is_complete AND close IS NOT NULL
           ORDER BY ts DESC LIMIT 1
         ) AS latest_bar
         LEFT JOIN LATERAL (
           SELECT close FROM price_bars
           WHERE symbol = $1 AND timeframe = 'D' AND is_complete AND close IS NOT NULL
             AND ts < latest_bar.ts
           ORDER BY ts DESC LIMIT 1
         ) AS previous_bar ON TRUE`,
        [symbol],
      ),
      pool.query(
        `SELECT zone_type, lo, hi, center, score, timeframes, touches, distance_pct,
                vol_density, high_volume, is_hidden, origin_side
         FROM sr_zones WHERE symbol = $1
         ORDER BY score DESC, center ASC`,
        [symbol],
      ),
    ]);

    const numeric = (value: string | number | null) => value === null ? null : Number(value);
    const bars = barsResult.rows.reverse().map((row) => ({
      ts: String(row.ts),
      close: Number(row.close),
    }));
    const last = latestResult.rows[0];
    const zones = zonesResult.rows.map((row) => ({
      ...row,
      lo: Number(row.lo),
      hi: Number(row.hi),
      center: Number(row.center),
      score: Number(row.score),
      distance_pct: numeric(row.distance_pct),
      vol_density: numeric(row.vol_density),
    }));

    return NextResponse.json({
      symbol,
      timeframe,
      bars,
      latest: last ? {
        ts: String(last.ts),
        close: Number(last.close),
        changePct: numeric(last.change_pct),
      } : null,
      zones,
      sample: true,
    });
  } catch (error) {
    console.error("Stock detail query failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(
      { error: "อ่านข้อมูลหุ้นไม่ได้ ตรวจสอบการเชื่อมต่อ PostgreSQL และตาราง price_bars/sr_zones" },
      { status: 503 },
    );
  }
}
