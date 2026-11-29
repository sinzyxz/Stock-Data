"use client";

import { useEffect, useMemo, useState } from "react";
import CloseLineChart from "@/components/CloseLineChart";
import ZoneList from "@/components/ZoneList";
import { TIMEFRAMES, type StockDetail, type Timeframe, type Zone } from "@/lib/data";

type StockOption = { symbol: string; latest_date: string };
const fmt = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (date: string) => new Date(date).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function StockDashboard() {
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [symbol, setSymbol] = useState("AMD");
  const [timeframe, setTimeframe] = useState<Timeframe>("D");
  const [detail, setDetail] = useState<StockDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [stocksLoading, setStocksLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/stocks", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error((await response.json()).error || "โหลดรายชื่อหุ้นไม่สำเร็จ");
      return response.json();
    }).then((data: { symbols: StockOption[] }) => {
      if (!active) return;
      setStocks(data.symbols);
      if (data.symbols.length && !data.symbols.some((stock) => stock.symbol === "AMD")) setSymbol(data.symbols[0].symbol);
    }).catch((reason: Error) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setStocksLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!stocks.some((stock) => stock.symbol === symbol)) return;
    let active = true;
    setLoading(true);
    setDetail(null);
    setError("");
    fetch(`/api/stocks/${encodeURIComponent(symbol)}?timeframe=${timeframe}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error || "โหลดข้อมูลหุ้นไม่สำเร็จ");
        return response.json() as Promise<StockDetail>;
      })
      .then((data) => { if (active) setDetail(data); })
      .catch((reason: Error) => { if (active) { setDetail(null); setError(reason.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [symbol, timeframe, stocks]);

  const visibleDetail = detail?.symbol === symbol && detail.timeframe === timeframe ? detail : null;
  const nearest = useMemo(() => {
    const zones = visibleDetail?.zones ?? [];
    const near = (type: Zone["zone_type"]) => zones.filter((zone) => zone.zone_type === type)
      .sort((a, b) => Math.abs(a.center - (visibleDetail?.latest?.close ?? 0)) - Math.abs(b.center - (visibleDetail?.latest?.close ?? 0)))[0];
    return { support: near("support"), resistance: near("resistance") };
  }, [visibleDetail]);

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="StockZone หน้าหลัก"><span className="brand-mark">S</span><span>STOCK<span className="brand-accent">ZONE</span></span></a>
      <nav className="nav-links" aria-label="เมนูหลัก"><a className="active" href="#market">ตลาด</a><a href="#levels">แนวรับแนวต้าน</a><a href="#about">เกี่ยวกับข้อมูล</a></nav>
      <span className="demo-label"><i/> PERSONAL · LEARNING</span>
    </header>

    <section className="intro" id="top">
      <div><p className="eyebrow">STOCK DATA · TECHNICAL ZONES</p><h1>แนวรับ <span>·</span> แนวต้าน</h1><p className="subtitle">ราคาปิดและโซนราคาจากข้อมูลในฐานข้อมูลโปรเจกต์</p></div>
      <label className="stock-picker"><span>เลือกหุ้น</span><select value={symbol} onChange={(event) => setSymbol(event.target.value)} disabled={!stocks.length} aria-label="เลือกหุ้น">
        {stocks.map((stock) => <option value={stock.symbol} key={stock.symbol}>{stock.symbol}</option>)}
      </select></label>
    </section>

    {error && <div className="error-box" role="alert"><strong>เชื่อมต่อข้อมูลไม่สำเร็จ</strong><span>{error}</span></div>}
    {!stocks.length && !error && (stocksLoading
      ? <div className="loading-state">กำลังโหลดรายชื่อหุ้นจากฐานข้อมูล…</div>
      : <div className="loading-state">ยังไม่มีข้อมูลหุ้นในฐานข้อมูล ลองรัน pipeline เพื่อโหลดข้อมูลก่อน</div>)}

    {stocks.length > 0 && <>
      <section className="summary-cards" id="market" aria-label="สรุปราคาหุ้น">
        <article className="summary-card"><span className="card-label">ราคาปิดล่าสุด</span><strong className="card-value">{visibleDetail?.latest ? fmt(visibleDetail.latest.close) : loading ? "กำลังโหลด…" : "—"}</strong><span className="card-detail">{visibleDetail?.latest ? `${formatDate(visibleDetail.latest.ts)} · USD` : "แท่ง D ล่าสุดที่ปิดแล้ว"}</span>{visibleDetail?.latest?.changePct !== null && visibleDetail?.latest?.changePct !== undefined && <span className={`change ${visibleDetail.latest.changePct >= 0 ? "up" : "down"}`}>{visibleDetail.latest.changePct >= 0 ? "▲" : "▼"} {Math.abs(visibleDetail.latest.changePct).toFixed(2)}% จากวันก่อน</span>}</article>
        <SummaryZone label="แนวรับใกล้สุด" zone={nearest.support} loading={loading} type="support" />
        <SummaryZone label="แนวต้านใกล้สุด" zone={nearest.resistance} loading={loading} type="resistance" />
      </section>

      <section className="panel chart-panel">
        <div className="chart-heading"><div><h2>ราคาปิดย้อนหลัง</h2><p>แสดงเส้นราคาปิดและแถบโซนแนวรับ–แนวต้าน</p></div><div className="timeframe-tabs" role="group" aria-label="เลือกช่วงเวลา">
          {TIMEFRAMES.map((tf) => <button key={tf} className={timeframe === tf ? "selected" : ""} onClick={() => setTimeframe(tf)} aria-pressed={timeframe === tf}>{tf}</button>)}
        </div></div>
        {loading ? <div className="loading-state chart-loading">กำลังอ่านข้อมูลจากฐานข้อมูล…</div> : <CloseLineChart bars={visibleDetail?.bars ?? []} zones={visibleDetail?.zones ?? []} />}
      </section>

      <section className="zone-columns" id="levels">
        <ZoneList type="support" zones={visibleDetail?.zones ?? []} />
        <ZoneList type="resistance" zones={visibleDetail?.zones ?? []} />
      </section>
    </>}

    <footer className="footer" id="about"><span>ข้อมูลจากฐานข้อมูล Stock-Data เพื่อการศึกษา · ไม่ใช่คำแนะนำในการลงทุน</span><span>แหล่งข้อมูล: pipeline ประมวลผลราคาหุ้น</span></footer>
  </main>;
}

function SummaryZone({ label, zone, loading, type }: { label: string; zone?: Zone; loading: boolean; type: "support" | "resistance" }) {
  const support = type === "support";
  return <article className="summary-card"><span className="card-label">{label}</span><strong className={`card-value ${support ? "support-text" : "resistance-text"}`}>{zone ? `${fmt(zone.lo)} – ${fmt(zone.hi)}` : loading ? "กำลังโหลด…" : "—"}</strong><span className="card-detail">{zone ? `กลางโซน ${fmt(zone.center)} · ${zone.timeframes || "ไม่ระบุ TF"}` : "อิงผลวิเคราะห์ล่าสุด"}</span>{zone?.distance_pct !== null && zone?.distance_pct !== undefined && <span className="change muted-change">ห่างจากราคาปิด {Math.abs(zone.distance_pct).toFixed(1)}%</span>}</article>;
}
