import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronRight, MapPin, Truck } from "lucide-react";
import { AccountHeading, OrderBadges, shippingLabels } from "@/components/account/AccountUI";
import { getCustomerOrder } from "@/lib/account";
import { formatNumber, formatToman } from "@/lib/format";
import { formatPostalCode } from "@/lib/address";

export const metadata: Metadata = { title: "جزئیات سفارش | لپ ایران" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getCustomerOrder(id);
  if (!order) notFound();
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const currentStep = order.status === "delivered" ? 3 : order.status === "shipped" ? 2 : 1;
  return <>
    <Link href="/account/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><ChevronRight className="size-4" />بازگشت به سفارش‌ها</Link>
    <AccountHeading title="جزئیات سفارش" description={`ثبت‌شده در ${new Date(order.createdAt).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" })}`} />
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">شناسه سفارش: <bdi className="font-mono text-foreground">{id}</bdi></p><OrderBadges status={order.status} paymentStatus={order.paymentStatus} /></div>
      {order.paymentStatus === "paid" && order.status !== "canceled" && <ol aria-label="مراحل سفارش" className="grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-4">{["پرداخت موفق", "آماده‌سازی", "ارسال سفارش", "تحویل سفارش"].map((label, index) => <li key={label} aria-current={index === currentStep ? "step" : undefined} className={`flex items-center gap-2 text-xs font-bold ${index <= currentStep ? "text-primary" : "text-muted-foreground"}`}><span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${index <= currentStep ? "bg-primary/10" : "bg-muted"}`}>{index < currentStep || currentStep === 3 ? <Check className="size-4" /> : formatNumber(index + 1)}</span>{label}</li>)}</ol>}
      {order.paymentReviewRequired && <p role="status" className="rounded-xl bg-orange-500/10 p-3 text-sm leading-7">وضعیت پرداخت شما در حال بررسی است. برای پیگیری با پشتیبانی تماس بگیرید.</p>}
      {order.paymentStatus !== "paid" && !order.paymentReviewRequired && <p className="text-sm leading-7 text-muted-foreground">پرداخت این سفارش تکمیل نشده است. برای راهنمایی درباره وضعیت سفارش با پشتیبانی تماس بگیرید.</p>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-border bg-card"><h2 className="border-b border-border p-5 font-black">کالاهای سفارش</h2><ul className="divide-y divide-border">{order.items.map((item, index) => <li key={`${item.productId}-${index}`} className="space-y-3 p-5"><h3 className="text-sm font-bold leading-7">{item.name}</h3><p className="text-xs text-muted-foreground">{item.warranty}</p><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-muted-foreground">{formatNumber(item.qty)} عدد × {formatToman(item.price)}</span><strong>{formatToman(item.price * item.qty)}</strong></div></li>)}</ul></section>
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5"><h2 className="flex items-center gap-2 font-black"><MapPin className="size-5 text-primary" />اطلاعات ارسال</h2><p className="text-sm leading-8">{order.address.city}، {order.address.address}</p><dl className="space-y-3 text-sm">
        <Detail label="گیرنده">{order.address.receiverName}</Detail><Detail label="شماره تماس"><bdi>{formatPostalCode(order.address.receiverPhone)}</bdi></Detail><Detail label="کد پستی"><bdi>{formatPostalCode(order.address.postalCode)}</bdi></Detail><Detail label="روش ارسال">{shippingLabels[order.shippingMethod]}</Detail><Detail label="زمان درخواستی تحویل"><bdi>{formatPostalCode(order.deliveryDate)} · {formatPostalCode(order.deliverySlot)}</bdi></Detail>
      </dl>{order.trackingCode ? <div className="rounded-xl bg-primary/5 p-4"><p className="flex items-center gap-2 text-sm font-bold"><Truck className="size-4 text-primary" />کد رهگیری مرسوله</p><p dir="ltr" className="mt-2 break-all text-right font-mono text-sm">{formatPostalCode(order.trackingCode)}</p></div> : order.paymentStatus === "paid" && order.status !== "canceled" ? <p className="text-xs leading-6 text-muted-foreground">کد رهگیری پس از ثبت ارسال در این بخش نمایش داده می‌شود.</p> : null}</section>
      <section className="rounded-2xl border border-border bg-card p-5"><h2 className="mb-5 font-black">خلاصه پرداخت</h2><dl className="space-y-4 text-sm"><Detail label="جمع کالاها">{formatToman(subtotal)}</Detail><Detail label="هزینه بسته‌بندی">{formatToman(order.shippingCost)}</Detail>{order.shippingMethod === "tipax" && <Detail label="هزینه ارسال">پس‌کرایه؛ پرداخت هنگام تحویل</Detail>}{(order.discountAmount ?? 0) > 0 && <Detail label="تخفیف سفارش">{formatToman(order.discountAmount ?? 0)}</Detail>}<div className="border-t border-border pt-4 font-bold"><Detail label="مبلغ نهایی">{formatToman(order.totalAmount)}</Detail></div>{order.zarinpalRefId && <Detail label="کد پیگیری پرداخت"><bdi className="break-all">{formatPostalCode(order.zarinpalRefId)}</bdi></Detail>}</dl><Link href="/support" className="mt-6 inline-flex text-sm font-bold text-primary">پشتیبانی و پیگیری سفارش ←</Link></section>
    </div>
  </>;
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-wrap justify-between gap-2"><dt className="text-muted-foreground">{label}</dt><dd className="max-w-full">{children}</dd></div>;
}
