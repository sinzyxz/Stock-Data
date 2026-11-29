export const TIMEFRAMES = ["D", "W", "M", "3M", "6M", "12M"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];

export type Bar = { ts: string; close: number };

export type Zone = {
  zone_type: "support" | "resistance";
  lo: number;
  hi: number;
  center: number;
  score: number;
  timeframes: string;
  touches: string;
  distance_pct: number | null;
  vol_density: number | null;
  high_volume: boolean | null;
  is_hidden: boolean | null;
  origin_side: string | null;
};

export type StockDetail = {
  symbol: string;
  timeframe: Timeframe;
  bars: Bar[];
  latest: { ts: string; close: number; changePct: number | null } | null;
  zones: Zone[];
  sample: true;
};
