"use client";
import { useState } from "react";
import Link from "next/link";
import { ChartPie } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { statusInfo, type StatusCounts } from "@/lib/overview-metrics";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/types/order";

export default function OrderStatusChart({ counts }: { counts: StatusCounts }) {
  const [mode, setMode] = useState<"payment" | "shipping">("shipping");
  const statuses = mode === "payment" ? PAYMENT_STATUSES : ORDER_STATUSES;
  const total = statuses.reduce((sum, key) => sum + counts[key], 0);
  const segments = statuses.map((key, index) => ({
    key, offset: statuses.slice(0, index).reduce((sum, prev) => sum + counts[prev], 0) / (total || 1) * 100,
    size: counts[key] / (total || 1) * 100, href: "/admin/orders?status=" + key,
  }));
  return <section className="ov-panel ov-status"><div className="ov-card-head"><div><h2><ChartPie/>وضعیت سفارش‌ها</h2><p>توزیع همه سفارش‌های فروشگاه</p></div>
    <select aria-label="نوع وضعیت سفارش‌ها" value={mode} onChange={event => setMode(event.target.value === "payment" ? "payment" : "shipping")}><option value="shipping">ارسال</option><option value="payment">پرداخت</option></select></div>
    <div className="ov-donut"><svg viewBox="0 0 160 160" aria-label="نمودار وضعیت سفارش‌ها"><circle cx="80" cy="80" r="65" fill="none" stroke="var(--ov-line)" strokeWidth="16"/>
{segments.filter(row => row.size > 0).map(({ key, size, offset, href }) => <a key={key} href={href} aria-label={statusInfo[key][0] + "، " + formatNumber(counts[key]) + " سفارش"}><title>{statusInfo[key][0] + ": " + formatNumber(counts[key])}</title><circle cx="80" cy="80" r="65" pathLength="100" transform="rotate(-90 80 80)" fill="none" stroke={statusInfo[key][1]} strokeWidth="16" strokeDasharray={`${size === 100 ? size : Math.max(.01, size - Math.min(size / 4, 1))} 100`} strokeDashoffset={-offset}/></a>)}</svg>
      <div><strong>{formatNumber(total)}</strong><span>کل سفارش‌ها</span></div></div>
    {!total && <p className="ov-range-note">هنوز سفارشی ثبت نشده است.</p>}
    <ul className="ov-legend">{segments.map(({ key, href }) => <li key={key}><Link href={href}><i style={{ background: statusInfo[key][1] }}/><span>{statusInfo[key][0]}</span><b>{formatNumber(counts[key])}</b><small>{formatNumber(total ? Math.round(counts[key] / total * 100) : 0)}٪</small></Link></li>)}</ul>
  </section>;
}
