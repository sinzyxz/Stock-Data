import type { Zone } from "@/lib/data";

const fmt = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ZoneList({ type, zones }: { type: "support" | "resistance"; zones: Zone[] }) {
  const support = type === "support";
  const rows = zones.filter((zone) => zone.zone_type === type).sort((a, b) =>
    support ? b.center - a.center : a.center - b.center,
  );

  return <section className="panel zone-panel">
    <div className="panel-heading">
      <h2><span className={`heading-mark ${support ? "support-mark" : "resistance-mark"}`} />{support ? "แนวรับ" : "แนวต้าน"}</h2>
      <span className={`count-pill ${support ? "" : "red-pill"}`}>{rows.length} โซน</span>
    </div>
    {rows.length === 0 ? <p className="empty-zones">ยังไม่มี{support ? "แนวรับ" : "แนวต้าน"}ในผลวิเคราะห์ล่าสุด</p> :
      <div className="zone-list">
        {rows.map((zone, index) => <article className="zone-row" key={`${zone.center}-${index}`}>
          <div className="zone-main">
            <strong>{fmt(zone.lo)} <span>–</span> {fmt(zone.hi)}</strong>
            <span className="zone-center">กลางโซน {fmt(zone.center)}</span>
          </div>
          <div className="zone-meta">
            <span>{zone.touches ? `แตะ ${zone.touches.replaceAll(":", " × ").replaceAll(",", " · ")}` : "ไม่ระบุจำนวนครั้ง"}</span>
            <span>คะแนน {zone.score.toLocaleString("th-TH", { maximumFractionDigits: 0 })}</span>
            <span>TF {zone.timeframes || "—"}</span>
            {zone.origin_side && <span>เกิดจาก {zone.origin_side}</span>}
          </div>
          <div className="zone-badges">
            {zone.distance_pct !== null && <span className="distance">{zone.distance_pct > 0 ? "+" : ""}{zone.distance_pct.toFixed(1)}%</span>}
            {zone.high_volume && <span className="badge volume-badge">Volume สูง</span>}
            {zone.is_hidden && <span className="badge hidden-badge">Hidden zone</span>}
            {zone.vol_density !== null && <span className="volume-density">Vol {zone.vol_density.toFixed(2)}×</span>}
          </div>
        </article>)}
      </div>}
    <p className="zone-note">โซนแสดงครบตามผลวิเคราะห์ล่าสุดของฐานข้อมูล · แนวต้านเดิมอาจทำหน้าที่เป็นแนวรับเมื่อราคายืนเหนือโซน</p>
  </section>;
}
