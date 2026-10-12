import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Types } from "mongoose";
import OrderPrintButton from "@/components/admin/OrderPrintButton";
import { BrandMark } from "@/components/brand/BrandLogo";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { OrderModel } from "@/models/Order";
import styles from "./print.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "برگه ارسال سفارش | لپ ایران",
  robots: { index: false, follow: false },
};

const shippingLabels = {
  tipax: "تیپاکس",
  pishtaz: "پیشتاز",
  express: "ارسال سریع",
};

export default async function OrderPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // This standalone print route has no dashboard layout; authorize before reading the order.
  if (!(await isAdminRequest())) redirect("/admin/login");
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();
  await connectDB();
  const order = await OrderModel.findById(id).lean();
  if (!order) notFound();

  const purchaseDate = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeZone: "Asia/Tehran",
  }).format(order.createdAt);

  return (
    <main className={styles.page} dir="rtl">
      <div className={styles.toolbar}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OrderPrintButton />
          <Link href={`/admin/orders?q=${id}`} className="text-sm underline underline-offset-4">
            بازگشت به سفارش
          </Link>
        </div>
        <p className="mt-3 text-sm leading-7">
          اندازه پیشنهادی کاغذ: A5. در تنظیمات چاپ، سربرگ و پابرگ مرورگر را غیرفعال کنید.
          می‌توانید برگه را به‌صورت پی‌دی‌اف هم ذخیره کنید.
        </p>
      </div>

      <article className={styles.sheet} aria-label="برگه ارسال سفارش">
        <header className={styles.header}>
          <div className={styles.brandHeader}>
            <BrandMark />
            <div>
              <p className={styles.brand}>لپ ایران</p>
              <h1>برگه ارسال سفارش</h1>
            </div>
          </div>
          <strong>{shippingLabels[order.shippingMethod]}</strong>
        </header>
        <div className={styles.orderInfo}>
          <p>شناسه سفارش: <bdi>{String(order._id)}</bdi></p>
          <p>تاریخ ثبت خرید: {purchaseDate}</p>
          {order.trackingCode && <p>کد رهگیری: <bdi>{order.trackingCode}</bdi></p>}
        </div>

        {(order.status === "canceled" || order.paymentStatus !== "paid") && (
          <p className={styles.notice}>
            {order.status === "canceled" ? "این سفارش لغو شده است." : "پرداخت این سفارش تأیید نشده است."}
          </p>
        )}

        <section className={styles.recipient} aria-labelledby="recipient-heading">
          <h2 id="recipient-heading">مشخصات گیرنده</h2>
          <p>نام و نام خانوادگی: <strong>{order.address.receiverName}</strong></p>
          <p>شماره تماس: <strong><bdi dir="ltr">{order.address.receiverPhone}</bdi></strong></p>
          <p>شهر: <strong>{order.address.city}</strong></p>
          <p className={styles.address}>نشانی کامل: <strong>{order.address.address}</strong></p>
          <p>کد پستی: <strong><bdi dir="ltr">{order.address.postalCode}</bdi></strong></p>
        </section>

        <table className={styles.items}>
          <caption>محتویات بسته</caption>
          <thead>
            <tr><th scope="col">ردیف</th><th scope="col">نام و مشخصات کالا</th><th scope="col">تعداد</th></tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={`${item.productId}-${index}`}>
                <td>{formatNumber(index + 1)}</td>
                <td>
                  <strong><bdi>{item.name}</bdi></strong>
                  {item.warranty && <p className={styles.warranty}>گارانتی: {item.warranty}</p>}
                </td>
                <td>{formatNumber(item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={styles.total}>
          تعداد کل کالاها: <strong>{formatNumber(order.items.reduce((sum, item) => sum + item.qty, 0))} عدد</strong>
        </p>
        {order.shippingPaymentStatus === "POST_PAID_ON_DELIVERY" && (
          <p className={styles.shippingNote}>هزینه ارسال به‌صورت پس‌کرایه توسط گیرنده پرداخت می‌شود.</p>
        )}
      </article>
    </main>
  );
}
