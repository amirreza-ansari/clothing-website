import type { Metadata } from "next";
import Link from "next/link";
import { AccountHeading, EmptyOrders, OrderCard } from "@/components/account/AccountUI";
import { getCustomerOrders } from "@/lib/account";
import { customerOrderFilters, parseCustomerOrdersQuery } from "@/lib/account-validation";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "سفارش‌های من | لپ ایران" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseCustomerOrdersQuery(await searchParams);
  const { orders, total, page, pages } = await getCustomerOrders(query);
  const pageHref = (number: number) => `/account/orders?status=${query.status}&page=${number}`;
  return <>
    <AccountHeading title="سفارش‌های من" description="تاریخچه خرید، وضعیت پرداخت و مسیر ارسال سفارش‌هایتان را ببینید." />
    <nav aria-label="فیلتر سفارش‌ها" className="flex flex-wrap gap-2">{Object.entries(customerOrderFilters).map(([value, label]) => <Link key={value} href={`/account/orders?status=${value}`} aria-current={query.status === value ? "page" : undefined} className={cn("rounded-xl border border-border px-4 py-2.5 text-sm font-semibold", query.status === value ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>{label}</Link>)}</nav>
    <p className="text-sm text-muted-foreground">{formatNumber(total)} سفارش</p>
    <div className="space-y-4">{orders.length ? orders.map((order) => <OrderCard key={String(order._id)} order={order} />) : <EmptyOrders filtered={query.status !== "all"} />}</div>
    {pages > 1 && <nav aria-label="صفحه‌بندی سفارش‌ها" className="flex items-center justify-between gap-3 text-sm"><div>{page > 1 && <Link className="rounded-xl border border-border px-4 py-2" href={pageHref(page - 1)}>صفحه قبل</Link>}</div><span>صفحه {formatNumber(page)} از {formatNumber(pages)}</span><div>{page < pages && <Link className="rounded-xl border border-border px-4 py-2" href={pageHref(page + 1)}>صفحه بعد</Link>}</div></nav>}
  </>;
}
