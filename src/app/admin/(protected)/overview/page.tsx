import Link from "next/link";
import { Activity, ArrowLeft, ArrowUpLeft, Boxes, CircleHelp, ClipboardList, ExternalLink, Layers3, MessageSquare, Package, Pencil, Plus, ShoppingBag, Store, TicketPercent, Users, Wallet, Zap } from "lucide-react";
import { overview } from "@/lib/admin-overview";
import { getAdminNow } from "@/lib/admin-query";
import { change, faDate, stockLimit } from "@/lib/overview-metrics";
import { formatNumber, formatToman } from "@/lib/format";
import SalesChart from "@/components/admin/overview/SalesChart";
import OrderStatusChart from "@/components/admin/overview/OrderStatusChart";
import RecentOrders from "@/components/admin/overview/RecentOrders";
import TopProducts from "@/components/admin/overview/TopProducts";
import StoreIllustration from "@/components/admin/overview/StoreIllustration";
import { Delta, Empty, pathFor, Thumbnail } from "@/components/admin/overview/ReportUI";
import "./overview.css";

const sum = (numbers: number[]) => numbers.reduce((total, value) => total + value, 0);
const shortcuts = [
  { href: "/admin/products/new", title: "افزودن محصول", icon: Plus }, { href: "/admin/products", title: "مدیریت محصولات", icon: Package },
  { href: "/admin/categories", title: "دسته‌بندی‌ها", icon: Layers3 }, { href: "/admin/orders", title: "سفارش‌ها", icon: ShoppingBag },
  { href: "/admin/users", title: "مشتریان", icon: Users }, { href: "/admin/reviews", title: "دیدگاه‌ها", icon: MessageSquare },
  { href: "/admin/coupons", title: "تخفیف‌ها", icon: TicketPercent }, { href: "/admin/content", title: "ویرایش ویترین", icon: Store },
];

export default async function OverviewPage() {
  const data = await overview(await getAdminNow());
  const { sales, today, trends } = data;
  const daily = sales.map(point => point.sales);
  const stats = [
    { label: "فروش ۳۰ روز گذشته", value: sum(daily), unit: "تومان", detail: formatNumber(sum(sales.map(row => row.paid))) + " سفارش پرداخت‌شده", trend: daily, previous: sum(sales.map(point => point.previous)), icon: Wallet, color: "blue", help: "مبلغ نهایی سفارش‌های پرداخت‌شده، بر اساس تاریخ ثبت سفارش به وقت تهران." },
    { label: "تعداد سفارش‌ها", value: data.orders.total, detail: formatNumber(data.awaiting) + " سفارش آماده پردازش", trend: trends[0].slice(30), previous: sum(trends[0].slice(0, 30)), icon: ShoppingBag, color: "purple", help: "تعداد کل سفارش‌ها؛ روند و درصد تغییر برای سفارش‌های جدید در دو دوره ۳۰ روزه است." },
    { label: "محصولات فروشگاه", value: data.products, detail: formatNumber(sum(trends[1].slice(30))) + " محصول جدید در ۳۰ روز", trend: trends[1].slice(30), previous: sum(trends[1].slice(0, 30)), icon: Package, color: "amber", help: "تعداد محصولات فعلی کاتالوگ؛ روند و مقایسه بر اساس تاریخ ایجاد همین محصولات است." },
    { label: "تعداد مشتریان", value: data.customers, detail: formatNumber(sum(trends[2].slice(30))) + " ثبت‌نام در ۳۰ روز", trend: trends[2].slice(30), previous: sum(trends[2].slice(0, 30)), icon: Users, color: "green", help: "تعداد حساب‌های مشتری؛ روند و درصد تغییر مربوط به ثبت‌نام مشتریان فعلی در دو دوره ۳۰ روزه است." },
  ];
  return <div className="overview">
    <div className="ov-heading"><div><div className="ov-eyebrow"><span/> مرکز مدیریت فروشگاه</div><h1>نمای کلی داشبورد</h1></div>
      <div className="ov-actions"><Link className="ov-button secondary" href="/" target="_blank"><ExternalLink/>مشاهده فروشگاه</Link><Link className="ov-button primary" href="/admin/products/new"><Plus/>افزودن محصول جدید</Link></div></div>
    <section className="ov-hero"><StoreIllustration/><div className="ov-brief"><p className="ov-hero-label"><Activity size={14}/> گزارش امروز<span/> <time dateTime={today}>{faDate(today, { dateStyle: "full" })}</time></p>
      <h2>سلام، به مرکز مدیریت لب ایران خوش آمدید</h2><div className="ov-hero-facts"><div><small>فروش امروز</small><strong>{formatToman(sales.at(-1)!.sales)}</strong></div><div><small>سفارش‌های امروز</small><strong>{formatNumber(trends[0].at(-1)!)} سفارش</strong></div></div></div></section>
    <div className="ov-kpis">{stats.map(({ label, value, unit, detail, trend, previous, icon: Icon, color, help }) => <section key={label} className={"ov-panel ov-kpi " + color}>
      <div className="ov-kpi-head"><span className="ov-icon"><Icon size={18}/></span><h2>{label}</h2><span className="ov-info" tabIndex={0} aria-label={help}><CircleHelp size={14}/><span role="tooltip">{help}</span></span></div>
      <div className="ov-kpi-value">{formatNumber(value)} {unit && <small>{unit}</small>}</div>
      <div className="ov-spark"><Delta value={change(sum(trend), previous)} label="نسبت به ۳۰ روز قبل"/><svg viewBox="0 -2 92 29" preserveAspectRatio="none" role="img" aria-label={label + "؛ روند روزانه ۳۰ روز گذشته"}><path d={pathFor(trend, 92, 24, Math.max(1, ...trend))} fill="none" stroke="currentColor" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/></svg></div><p>{detail}</p>
    </section>)}</div>
    <div className="ov-split"><SalesChart initial={sales} today={today}/><OrderStatusChart counts={data.counts}/></div>
    <div className="ov-split"><TopProducts rankings={data.rankings}/><section className="ov-panel"><div className="ov-card-head"><div><h2><Zap/>دسترسی سریع</h2><p>ابزارهای روزمره مدیریت فروشگاه</p></div></div><div className="ov-shortcuts">{shortcuts.map(({ href, title, icon: Icon }) => <Link key={href} href={href}><Icon size={17}/>{title}<ArrowUpLeft size={12}/></Link>)}</div></section></div>
    <RecentOrders initial={data.orders}/>
    <section className="ov-panel" data-mentor="overview-stock"><div className="ov-card-head"><div><h2><Boxes/>هشدارهای موجودی</h2><p>پنج اولویت تأمین، پس از کسر تعداد رزروشده</p></div><Link className="ov-link" href="/admin/products">همه محصولات <ArrowLeft size={15}/></Link></div>
      {data.stock.length ? <ul className="ov-stock">{data.stock.map(row => <li key={String(row._id)}><Thumbnail image={row.image} name={row.name}/><strong>{row.name}</strong><div className="ov-level" style={{ "--tone": !row.available ? "#8793A3" : row.available === 1 ? "#F04452" : "#F59E0B" } as React.CSSProperties}><span className="ov-badge">{!row.available ? "ناموجود" : row.available === 1 ? "بحرانی" : "موجودی کم"}</span><span>{formatNumber(row.available)} عدد · حد هشدار {formatNumber(stockLimit)}</span><div className="ov-track"><i style={{ width: row.available / (stockLimit + 1) * 100 + "%" }}/></div></div><Link href={`/admin/products/${row._id}`} className="ov-link"><Pencil size={14}/>ویرایش موجودی</Link></li>)}</ul> : <Empty>موجودی قابل فروش همه محصولات بالاتر از حد هشدار است یا هنوز محصولی ثبت نشده است.</Empty>}
      <Link className="ov-link ov-stock-all" href="/admin/products?status=low">بررسی موجودی محصولات <ArrowLeft size={14}/></Link></section>
    <section className="ov-panel ov-follow"><h2><ClipboardList/>نیاز به پیگیری</h2><Link href="/admin/orders?status=processing">{formatNumber(data.awaiting)} سفارش پرداخت‌شده در انتظار پردازش <ArrowLeft size={14}/></Link><Link data-mentor="overview-reviews" href="/admin/reviews?status=pending">{formatNumber(data.reviews)} دیدگاه در انتظار تأیید <ArrowLeft size={14}/></Link></section>
  </div>;
}
