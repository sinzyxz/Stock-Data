import type { Bar, Zone } from "@/lib/data";

const WIDTH = 1000;
const HEIGHT = 330;
const PAD = { left: 66, right: 26, top: 24, bottom: 38 };
const money = (value: number) => `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default function CloseLineChart({ bars, zones }: { bars: Bar[]; zones: Zone[] }) {
  if (!bars.length) return <div className="chart-empty">ช่วงเวลานี้ยังไม่มีแท่งราคาที่ปิดแล้วในฐานข้อมูล</div>;

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const values = bars.map((bar) => bar.close);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin || Math.abs(rawMax) * 0.06 || 1;
  const min = rawMin - spread * 0.12;
  const max = rawMax + spread * 0.12;
  const x = (index: number) => PAD.left + (bars.length === 1 ? plotW / 2 : (index / (bars.length - 1)) * plotW);
  const y = (price: number) => PAD.top + ((max - price) / (max - min)) * plotH;
  const path = bars.map((bar, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(bar.close).toFixed(1)}`).join(" ");
  const visibleZones = zones
    .filter((zone) => zone.hi >= min && zone.lo <= max)
    .sort((a, b) => Math.abs(a.center - values.at(-1)!) - Math.abs(b.center - values.at(-1)!))
    .slice(0, 8);
  const ticks = Array.from({ length: 5 }, (_, i) => max - ((max - min) * i) / 4);
  const dateAt = (index: number) => new Date(bars[index].ts).toLocaleDateString("th-TH", { month: "short", year: "2-digit" });
  const dateIndexes = [0, Math.floor((bars.length - 1) / 2), bars.length - 1];

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="กราฟเส้นราคาปิดพร้อมช่วงแนวรับและแนวต้าน">
        <defs><linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9bea43" stopOpacity=".16"/><stop offset="100%" stopColor="#9bea43" stopOpacity="0"/></linearGradient></defs>
        {ticks.map((tick, i) => <g key={i}>
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="#243029" />
          <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end" className="axis-label">{money(tick)}</text>
        </g>)}
        {visibleZones.map((zone, i) => {
          const top = y(Math.min(zone.hi, max));
          const bottom = y(Math.max(zone.lo, min));
          const color = zone.zone_type === "support" ? "#9bea43" : "#ff8c70";
          return <g key={`${zone.zone_type}-${zone.center}-${i}`}>
            <rect x={PAD.left} y={top} width={plotW} height={Math.max(2, bottom - top)} fill={color} opacity=".085" />
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={top} y2={top} stroke={color} strokeDasharray="5 6" opacity=".52" />
            <title>{zone.zone_type === "support" ? "แนวรับ" : "แนวต้าน"} {money(zone.lo)}–{money(zone.hi)}</title>
          </g>;
        })}
        {bars.length > 1 && <path d={`${path} L${x(bars.length - 1)},${PAD.top + plotH} L${x(0)},${PAD.top + plotH} Z`} fill="url(#lineFill)" />}
        <path d={path} fill="none" stroke="#9bea43" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(bars.length - 1)} cy={y(values.at(-1)!)} r="5" fill="#9bea43" stroke="#101613" strokeWidth="2" />
        {dateIndexes.map((index) => <text key={index} x={x(index)} y={HEIGHT - 10} textAnchor={index === 0 ? "start" : index === bars.length - 1 ? "end" : "middle"} className="axis-label">{dateAt(index)}</text>)}
      </svg>
      <div className="chart-legend"><span><i className="legend-dot close-dot"/>ราคาปิด</span><span><i className="legend-dot support-dot"/>แนวรับ</span><span><i className="legend-dot resistance-dot"/>แนวต้าน</span></div>
    </div>
  );
}
