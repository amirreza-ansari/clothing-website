"use client";
import { useState } from "react";
import { Trophy } from "lucide-react";
import { formatNumber, formatToman } from "@/lib/format";
import type { Rankings } from "@/lib/overview-metrics";
import { Empty, Thumbnail } from "./ReportUI";

export default function TopProducts({ rankings }: { rankings: Rankings }) {
  const [sort, setSort] = useState<keyof Rankings>("quantity");
  const rows = rankings[sort];
  return <section className="ov-panel"><div className="ov-card-head"><div><h2><Trophy/>محصولات پرفروش</h2><p>پنج محصول برتر در ۳۰ روز گذشته</p></div>
    <select aria-label="مرتب‌سازی محصولات پرفروش" value={sort} onChange={event => setSort(event.target.value === "total" ? "total" : "quantity")}><option value="quantity">تعداد فروش</option><option value="total">درآمد</option></select></div>
    {rows.length ? <ol className="ov-ranked">{rows.map((row, index) => <li key={row.id}>
      <span className="ov-rank">{formatNumber(index + 1)}</span><Thumbnail image={row.image} name={row.name}/><div><strong>{row.name}</strong><div className="ov-track"><i style={{ width: (row[sort] / (rows[0][sort] || 1) * 100) + "%" }}/></div></div>
      <span className="ov-ranked-value"><b>{formatToman(row.total)}</b><small>{formatNumber(row.quantity)} عدد فروش</small></span>
    </li>)}</ol> : <Empty>پس از اولین فروش، محصولات پرفروش اینجا نمایش داده می‌شوند.</Empty>}</section>;
}
