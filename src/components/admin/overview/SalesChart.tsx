"use client";

import { useId, useState, useTransition } from "react";
import { CalendarDays, ChartNoAxesCombined } from "lucide-react";
import { loadSales } from "@/app/admin/(protected)/overview/report-actions";
import { change, faDate, fromPersianDate, ranges, shiftDay, validRange, type Range, type RangeKey, type SalesPoint } from "@/lib/overview-metrics";
import { formatNumber, formatToman } from "@/lib/format";
import { Delta, pathFor } from "./ReportUI";

const compact = new Intl.NumberFormat("fa-IR", { notation: "compact", maximumFractionDigits: 1 });
function Plot({ points, compare }: { points: SalesPoint[]; compare: boolean }) {
  const gradient = useId();
  const [active, setActive] = useState<number | null>(null);
  const index = Math.min(active ?? 0, points.length - 1);
  const point = points[index];
  const x = points.length === 1 ? 50 : index * 100 / (points.length - 1);
  const rawMax = Math.max(...points.map(row => Math.max(row.sales, compare ? row.previous : 0)));
  const magnitude = 10 ** Math.floor(Math.log10(rawMax || 1));
  const max = Math.ceil((rawMax || 1) / magnitude) * magnitude;
  const path = pathFor(points.map(row => row.sales), 1000, 160, max);
  const labels = [...new Set([0, 0.25, 0.5, 0.75, 1].map(at => Math.round((points.length - 1) * at)))];
  return <div className="ov-plot" dir="ltr">
    <div className="ov-axis">{[1, .75, .5, .25, 0].map(fraction => <span key={fraction}>{rawMax || !fraction ? compact.format(max * fraction) : ""}</span>)}</div>
    <div className="ov-canvas" onPointerLeave={() => setActive(null)}>
      {[0, 25, 50, 75, 100].map(top => <i key={top} className="ov-gridline" style={{ top: top + "%" }}/>)}
      <svg viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3986ff" stopOpacity=".28"/><stop offset="100%" stopColor="#3986ff" stopOpacity=".02"/></linearGradient></defs>
        {points.length > 1 && <path d={path + " L1000,160 L0,160 Z"} fill={`url(#${gradient})`}/>}
        {compare && <path d={pathFor(points.map(row => row.previous), 1000, 160, max)} fill="none" stroke="#8F9DB2" strokeDasharray="4 5" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
        <path d={path} fill="none" stroke="#0866F5" strokeWidth="2.6" vectorEffect="non-scaling-stroke"/>
      </svg>
      {(active !== null || points.length === 1) && <i className="ov-point" style={{ left: x + "%", top: (100 - point.sales / max * 100) + "%" }}/>}
      {compare && points.length === 1 && <i className="ov-point" style={{ left: "50%", top: (100 - point.previous / max * 100) + "%", background: "#8F9DB2", boxShadow: "none" }}/>}
      {!rawMax && active === null && <span className="ov-no-sales" dir="rtl">در این بازه فروشی ثبت نشده است.</span>}
      <input type="range" className="ov-hit" min={0} max={Math.max(points.length - 1,1)} value={index} aria-label="بررسی فروش روزانه" aria-valuetext={faDate(point.day) + "، " + formatToman(point.sales) + (compare ? "، دوره قبل " + formatToman(point.previous) : "")}
        onFocus={() => setActive(index)} onBlur={() => setActive(null)} onChange={event => setActive(Math.min(+event.target.value, points.length - 1))}
        onPointerMove={event => { const rect = event.currentTarget.getBoundingClientRect(); setActive(Math.min(points.length - 1, Math.max(0, Math.round((event.clientX - rect.left) / rect.width * (points.length - 1))))); }}/>
      {active !== null && <div className="ov-tip" dir="rtl" style={{ left: x + "%", transform: `translateX(-${x}%)` }}><b>{faDate(point.day)}</b><span>فروش: {formatToman(point.sales)}</span><span>{formatNumber(point.paid)} سفارش پرداخت‌شده</span>{compare && <span>{faDate(point.previousDay)}: {formatToman(point.previous)}</span>}</div>}
    </div><div className="ov-dates">{labels.map(at => <span key={at}>{faDate(points[at].day)}</span>)}</div>
  </div>;
}
export default function SalesChart({ initial, today }: { initial: SalesPoint[]; today: string }) {
  const [points, setPoints] = useState(initial);
  const [range, setRange] = useState<RangeKey>("30");
  const [applied, setApplied] = useState<RangeKey>("30");
  const [compare, setCompare] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const total = points.reduce((sum, row) => sum + row.sales, 0);
  const previous = points.reduce((sum, row) => sum + row.previous, 0);
  function fetchRange(key: RangeKey, dates: Range) {
    setError("");
    startTransition(async () => {
      try { const series = key === "30" ? initial : await loadSales(dates); setPoints(series); setApplied(key); }
      catch { setError("دریافت گزارش ممکن نشد. دوباره تلاش کنید."); setRange(applied); }
    });
  }
  return <section className="ov-panel ov-sales" data-mentor="overview-sales">
    <div className="ov-card-head"><div><h2><ChartNoAxesCombined/>روند فروش</h2><p>مبلغ سفارش‌های پرداخت‌شده به تومان</p></div>
      <label className="ov-picker"><CalendarDays size={15}/><select aria-label="بازه گزارش فروش" disabled={pending} value={range} onChange={event => {
        const next = event.target.value as RangeKey; setRange(next); setError("");
        if (next !== "custom") fetchRange(next, { start: shiftDay(today, 1 - Number(next)), end: today });
      }}>{Object.entries(ranges).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label></div>
    {range === "custom" && <form className="ov-custom" onSubmit={event => {
      event.preventDefault(); const data = new FormData(event.currentTarget);
      const start = fromPersianDate(String(data.get("start"))); const end = fromPersianDate(String(data.get("end")));
      if (!start || !end || !validRange(start, end, today)) { setError("دو تاریخ شمسی معتبر تا امروز و با فاصله حداکثر یک سال وارد کنید."); return; }
      fetchRange("custom", { start, end });
    }}>{(["start", "end"] as const).map((name, index) => <label key={name}>{index ? "تا تاریخ" : "از تاریخ"}<input name={name} required dir="ltr" placeholder="۱۴۰۵/۰۱/۰۱" defaultValue={faDate(index ? points.at(-1)!.day : points[0].day, { year: "numeric", month: "2-digit", day: "2-digit" })}/></label>)}<button disabled={pending}>اعمال بازه</button></form>}
    {error && <p className="ov-error" role="alert">{error}</p>}
    <div aria-busy={pending} className={pending ? "ov-updating" : ""}>
      <div className="ov-sales-total"><strong>{formatNumber(total)}</strong><small>تومان</small>{compare && <Delta value={change(total, previous)} label="نسبت به دوره قبل"/>}</div>
      <div className="ov-range-note">{faDate(points[0].day)} تا {faDate(points.at(-1)!.day, { day: "numeric", month: "long", year: "numeric" })}</div>
      <Plot key={points[0].day + points.at(-1)!.day} points={points} compare={compare}/>
    </div>
    <div className="ov-chart-foot"><span><i className="ov-dot"/>فروش دوره{compare && <><i className="ov-dot previous"/>دوره قبل</>}</span><label><input type="checkbox" checked={compare} onChange={event => setCompare(event.target.checked)}/>مقایسه با دوره قبل</label></div>
  </section>;
}
