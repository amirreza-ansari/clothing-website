import Link from "next/link";
import { ChevronLeft, Package, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber, formatToman } from "@/lib/format";
import type { OrderItem, OrderStatus, PaymentStatus } from "@/types/order";

export const orderStatusLabels = { processing: "در حال آماده‌سازی", shipped: "ارسال‌شده", delivered: "تحویل‌شده", canceled: "لغوشده" };
export const paymentStatusLabels = { pending: "در انتظار پرداخت", paid: "پرداخت‌شده", failed: "پرداخت ناموفق" };
export const shippingLabels = { pishtaz: "پست پیشتاز", tipax: "تیپاکس", express: "ارسال سریع" };

export function AccountHeading({ title, description }: { title: string; description: string }) {
  return <header><h1 className="text-2xl font-black sm:text-3xl">{title}</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p></header>;
}

export function OrderBadges({ status, paymentStatus }: { status: OrderStatus; paymentStatus: PaymentStatus }) {
  return <div className="flex flex-wrap gap-2 text-xs font-bold">
    <span className={`rounded-lg px-2.5 py-1.5 ${paymentStatus === "paid" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-orange-500/10 text-orange-700 dark:text-orange-400"}`}>{paymentStatusLabels[paymentStatus]}</span>
    {(paymentStatus === "paid" || status === "canceled") && <span className="rounded-lg bg-muted px-2.5 py-1.5">{orderStatusLabels[status]}</span>}
  </div>;
}

export function EmptyOrders({ filtered = false }: { filtered?: boolean }) {
  return <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-14 text-center">
    <ShoppingBag className="mx-auto mb-4 size-10 text-primary" aria-hidden="true" />
    <h2 className="font-bold">{filtered ? "سفارشی در این بخش ندارید" : "هنوز سفارشی ثبت نکرده‌اید"}</h2>
    <p className="mt-2 text-sm leading-7 text-muted-foreground">{filtered ? "می‌توانید سفارش‌های دیگر خود را در بخش همه سفارش‌ها ببینید." : "بعد از اولین خرید، جزئیات و وضعیت سفارش شما اینجا نمایش داده می‌شود."}</p>
    <Button asChild className="mt-5"><Link href={filtered ? "/account/orders" : "/products"}>{filtered ? "همه سفارش‌ها" : "مشاهده محصولات"}</Link></Button>
  </div>;
}

export function OrderCard({ order }: { order: { _id: unknown; createdAt: Date; items: OrderItem[]; totalAmount: number; status: OrderStatus; paymentStatus: PaymentStatus } }) {
  const id = String(order._id);
  return <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Package className="size-5" aria-hidden="true" /></span><div><p className="text-sm font-bold">سفارش <bdi>{id.slice(-8).toUpperCase()}</bdi></p><time dateTime={new Date(order.createdAt).toISOString()} className="mt-1 block text-xs text-muted-foreground">{new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(order.createdAt))}</time></div></div>
      <OrderBadges status={order.status} paymentStatus={order.paymentStatus} />
    </div>
    <p className="mt-5 line-clamp-2 text-sm leading-7">{order.items.map((item) => item.name).join("، ")}</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <div className="text-sm"><strong>{formatToman(order.totalAmount)}</strong><span className="mr-3 text-xs text-muted-foreground">{formatNumber(order.items.reduce((sum, item) => sum + item.qty, 0))} کالا</span></div>
      <Link href={`/account/orders/${id}`} className="inline-flex items-center gap-1 rounded-lg py-2 text-sm font-bold text-primary">جزئیات و پیگیری<ChevronLeft className="size-4" aria-hidden="true" /></Link>
    </div>
  </article>;
}
