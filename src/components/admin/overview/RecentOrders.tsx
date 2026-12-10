"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardList, Search } from "lucide-react";
import { loadOrders } from "@/app/admin/(protected)/overview/report-actions";
import { formatNumber, formatToman } from "@/lib/format";
import { initialQuery, faDate, statusInfo, orderPageSize, type OrderPage, type OrderQuery } from "@/lib/overview-metrics";
import { Empty } from "./ReportUI";

export default function RecentOrders({ initial }: { initial: OrderPage }) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState(initialQuery);
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const [busy, transition] = useTransition();
  function request(updates: Partial<OrderQuery>) {
    const next = { ...query, page: 1, ...updates };
    setError(false);
    transition(async () => {
      try { const result = await loadOrders(next); setQuery({ ...next, page: result.page }); setData(result); }
      catch { setError(true); }
    });
  }
  const pages = Math.ceil(data.total / orderPageSize);
  return <section className="ov-panel" data-mentor="overview-orders">
    <div className="ov-card-head"><div><h2><ClipboardList/>آخرین سفارش‌ها</h2><p>پیگیری خریدها و وضعیت سفارش‌های مشتریان</p></div><Link className="ov-link" href="/admin/orders">همه سفارش‌ها <ArrowLeft size={15}/></Link></div>
    <div className="ov-tools"><form className="ov-search" onSubmit={event => { event.preventDefault(); request({ q: text }); }}><input aria-label="جستجوی سفارش" placeholder="نام مشتری، محصول یا شماره سفارش" value={text} maxLength={100} onChange={event => setText(event.target.value)}/><button disabled={busy} aria-label="اعمال جستجو"><Search size={16}/></button></form>
      <select value={query.status} aria-label="فیلتر وضعیت سفارش" disabled={busy} onChange={event => request({ status: event.target.value })}><option value="">همه وضعیت‌ها</option>{Object.entries(statusInfo).map(([key, value]) => <option key={key} value={key}>{value[0]}</option>)}</select>
      <select value={query.sort} aria-label="مرتب‌سازی سفارش‌ها" disabled={busy} onChange={event => request({ sort: event.target.value })}><option value="latest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="amount">بیشترین مبلغ</option></select></div>
    {error && <p role="alert" className="ov-error">دریافت سفارش‌ها ممکن نشد. دوباره تلاش کنید.</p>}
    <div aria-busy={busy} className={busy ? "ov-updating" : ""}>{data.rows.length ? <div className="ov-table-scroll" tabIndex={0} role="region" aria-label="جدول سفارش‌ها"><table><thead><tr>{["شماره سفارش", "مشتری", "محصول", "مبلغ", "وضعیت", "تاریخ ثبت", "عملیات"].map(name => <th key={name}>{name}</th>)}</tr></thead>
      <tbody>{data.rows.map(row => <tr key={row.id}><td><bdi className="ov-code" title={row.id}>#{row.id.slice(-6)}</bdi></td><td><span className="ov-customer"><i>{row.customer.trim().charAt(0)}</i>{row.customer}</span></td>
      <td className="ov-product-cell">{row.product}{row.extra > 0 && <small> و {formatNumber(row.extra)} محصول دیگر</small>}</td><td className="ov-money">{formatToman(row.total)}</td>
      <td><span className="ov-badge" style={{ "--tone": statusInfo[row.status][1] } as React.CSSProperties}>{statusInfo[row.status][0]}</span><small className="ov-pay">{statusInfo[row.payment][0]}</small></td>
      <td>{faDate(row.createdAt, { dateStyle: "short" })}</td><td><Link prefetch={false} className="ov-link" href={`/admin/orders?q=${row.id}`}>جزئیات <ChevronLeft size={14}/></Link></td></tr>)}</tbody></table></div>
      : <Empty>{query.q || query.status ? "سفارشی با این مشخصات پیدا نشد." : "هنوز سفارشی ثبت نشده است."}</Empty>}</div>
    <div className="ov-pagination"><span>{formatNumber(data.total)} سفارش</span>{pages > 1 && <div><button aria-label="صفحه قبلی" disabled={busy || data.page === 1} onClick={() => request({ page: data.page - 1 })}><ChevronRight size={16}/></button><span>صفحه {formatNumber(data.page)} از {formatNumber(pages)}</span><button aria-label="صفحه بعدی" disabled={busy || data.page === pages} onClick={() => request({ page: data.page + 1 })}><ChevronLeft size={16}/></button></div>}</div>
  </section>;
}
