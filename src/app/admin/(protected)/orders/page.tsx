import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { adminQuery } from "@/lib/admin-query";
import {
  PageHeading,
  SearchFilter,
  Pagination,
  Field,
  Badge,
  EmptyState,
} from "@/components/admin/AdminUI";
import ActionForm from "@/components/admin/ActionForm";
import OrderItems, { type AdminOrderItem } from "@/components/admin/OrderItems";
import OrderDeleteButton from "@/components/admin/OrderDeleteButton";
import Link from "next/link";
import ProductImage from "@/components/catalog/ProductImage";
import { updateOrder } from "@/app/admin/manage-actions";
import { retryOrderSms } from "@/app/admin/manage-actions";
import { SmsNotificationModel } from "@/models/SmsNotification";
import { formatNumber, formatToman } from "@/lib/format";
import { productPath } from "@/lib/urls";
import { UserRound, ChevronDown, MapPin, CalendarClock, Printer } from "lucide-react";
import type { OrderStatus, PaymentStatus } from "@/types/order";
import { Types } from "mongoose";
import { markAdminNotificationForEntityViewed } from "@/lib/admin-notifications";
const statusLabels: Record<string, string> = {
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  canceled: "لغو شده",
};
const paymentLabels: Record<string, string> = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  failed: "پرداخت ناموفق",
};
const shippingLabels: Record<string, string> = {
  tipax: "تیپاکس",
  pishtaz: "پیشتاز",
  express: "ارسال سریع",
};

function formatPurchaseDateTime(value: Date | string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(value));
}
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  await connectDB();
  if (q && Types.ObjectId.isValid(q)) await markAdminNotificationForEntityViewed("purchase", q);
  const filter = {
    ...(q
      ? {
          $or: [
            { "address.receiverName": regex },
            { "address.receiverPhone": regex },
            { trackingCode: regex },
            ...(Types.ObjectId.isValid(q)
              ? [{ _id: new Types.ObjectId(q) }]
              : []),
          ],
        }
      : {}),
    ...(Object.hasOwn(statusLabels, status)
      ? { status: status as OrderStatus }
      : Object.hasOwn(paymentLabels, status)
        ? { paymentStatus: status as PaymentStatus }
        : status === "review"
          ? { paymentReviewRequired: true }
          : {}),
  };
  const [orders, total] = await Promise.all([
    OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(20).lean(),
    OrderModel.countDocuments(filter),
  ]);
  // Resolve catalog images and current URLs in one query; retain purchase snapshots.
  const productIds = [
    ...new Set(orders.flatMap((order) => order.items.map((item) => item.productId))),
  ].filter((id) => Types.ObjectId.isValid(id));
  const [products, notifications] = await Promise.all([
    ProductModel.find({ _id: { $in: productIds } }).select("slug images").lean(),
    SmsNotificationModel.find({ orderId: { $in: orders.map((order) => order._id) } })
      .sort({ createdAt: -1 })
      .lean(),
  ]);
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const notificationsByOrder = new Map<string, typeof notifications>();
  for (const notification of notifications) {
    const key = String(notification.orderId);
    const current = notificationsByOrder.get(key) ?? [];
    current.push(notification);
    notificationsByOrder.set(key, current);
  }
  return (
    <>
      <PageHeading
        title="سفارش‌ها"
        description="از پرداخت تا تحویل؛ سفارش‌ها و کدهای رهگیری را در یکجا پیگیری کنید."
      />
      <SearchFilter
        q={q}
        status={status}
        options={[
          ...Object.entries(statusLabels),
          ...Object.entries(paymentLabels),
          ["review", "نیازمند بررسی پرداخت"],
        ].map(([value, label]) => ({ value, label }))}
      />
      {!orders.length && <EmptyState text="سفارشی با این مشخصات پیدا نشد." />}
      <div className="space-y-4">
        {orders.map((order) => {
          const items: AdminOrderItem[] = order.items.map((item) => {
            const product = productsById.get(item.productId);
            return {
              ...item,
              image: product?.images?.[0],
              href: product?.slug ? productPath(product.slug) : undefined,
            };
          });
          return (
            <details data-mentor-record={String(order._id)}
              key={`${order._id}-${order.updatedAt}`}
              className="admin-panel group min-w-0 open:border-primary/30"
            >
              <summary className="list-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <UserRound aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 basis-[calc(100%-3.25rem)] sm:basis-0">
                    <h2 className="text-sm font-bold">{order.address.receiverName}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <CalendarClock className="size-3.5" aria-hidden="true" />
                      <time dateTime={new Date(order.createdAt).toISOString()}>
                        ثبت خرید: {formatPurchaseDateTime(order.createdAt)}
                      </time>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={order.paymentStatus === "paid" ? "green" : "orange"}>
                      {paymentLabels[order.paymentStatus]}
                    </Badge>
                    <Badge tone={order.status === "delivered" ? "green" : order.status === "shipped" ? "blue" : "gray"}>
                      {statusLabels[order.status]}
                    </Badge>
                  </div>
                  <p className="flex w-full items-center justify-between gap-2 text-sm font-extrabold sm:block sm:w-auto sm:text-left">
                    <span className="text-[11px] font-normal text-muted-foreground sm:mb-1 sm:block">مبلغ سفارش</span>
                    {formatToman(order.totalAmount)}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-3 border-t border-border/70 pt-4">
                  <div className="flex shrink-0 gap-1.5">
                    {items.slice(0, 3).map((item, index) => (
                      <span key={`${item.productId}-${index}`} className={`relative size-14 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-white ${index > 0 ? "hidden sm:block" : ""}`}>
                        <ProductImage src={item.image} alt="" sizes="56px" compact />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-bold leading-6 [overflow-wrap:anywhere]">
                      {items.map((item) => item.name).join("، ")}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {formatNumber(items.length)} نوع کالا · {formatNumber(items.reduce((sum, item) => sum + item.qty, 0))} عدد
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-primary">
                    <span className="hidden sm:inline">جزئیات سفارش</span>
                    <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                  </span>
                </div>
              </summary>
              <div className="mt-5 grid items-start gap-6 border-t border-border pt-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="break-all text-xs text-muted-foreground">
                      شناسه سفارش: <bdi>{String(order._id)}</bdi>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/orders/${order._id}/print`}
                        target="_blank"
                        rel="noopener noreferrer"
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-xs font-bold text-primary hover:bg-primary/5"
                      >
                        <Printer aria-hidden="true" className="size-4" />
                        چاپ برگه ارسال
                        <span className="sr-only"> (در زبانه جدید)</span>
                      </Link>
                      <OrderDeleteButton
                        orderId={String(order._id)}
                        receiverName={order.address.receiverName}
                      />
                    </div>
                  </div>
                  <OrderItems items={items} />
                  <p className="mt-4 text-xs text-muted-foreground">
                    هزینه ارسال: {formatToman(order.shippingCost)}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    زمان ثبت خرید: {formatPurchaseDateTime(order.createdAt)}
                  </p>
                  {order.zarinpalRefId && (
                    <p className="mt-2 text-xs">
                      شناسه مرجع پرداخت: <bdi>{order.zarinpalRefId}</bdi>
                    </p>
                  )}
                  {order.discountCode && (
                    <p className="mt-2 text-xs">
                      کد تخفیف: <bdi>{order.discountCode}</bdi> · {formatToman(order.discountAmount ?? 0)} تخفیف
                    </p>
                  )}
                </div>
                <div className="min-w-0 rounded-2xl border border-border bg-background p-4 sm:p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <MapPin className="size-4 text-primary" />
                    اطلاعات دریافت سفارش
                  </h3>
                  <p className="text-sm leading-8">
                    {order.address.city}، {order.address.address}
                  </p>
                  <p className="text-xs leading-7 text-muted-foreground">
                    کد پستی: {order.address.postalCode}
                    <br />
                    تلفن: <bdi>{order.address.receiverPhone}</bdi>
                    <br />
                    {shippingLabels[order.shippingMethod]} · {order.deliveryDate}{" "}
                    · {order.deliverySlot}
                  </p>
                  {(order.paymentReviewRequired ||
                    order.fulfillmentStatus === "manual") && (
                    <p className="my-4 rounded-xl bg-orange-500/10 p-3 text-xs leading-7 text-orange-700 dark:text-orange-400">
                      نیاز به بررسی دستی:{" "}
                      {order.fulfillmentNote ||
                        "تطبیق پرداخت و رزرو موجودی را بررسی کنید."}
                    </p>
                  )}
                  {order.paymentStatus === "paid" &&
                  order.status !== "canceled" ? (
                    <ActionForm mentorId="order" action={updateOrder} className="mt-5">
                      <input type="hidden" name="id" value={String(order._id)} />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="وضعیت ارسال">
                          <select name="status" defaultValue={order.status}>
                            {Object.entries(statusLabels)
                              .filter(
                                ([value]) =>
                                  value === order.status ||
                                  (order.status === "processing" &&
                                    value === "shipped") ||
                                  (order.status === "shipped" &&
                                    value === "delivered"),
                              )
                              .map(([v, l]) => (
                                <option key={v} value={v}>
                                  {l}
                                </option>
                              ))}
                          </select>
                        </Field>
                        <Field label="کد رهگیری">
                          <input
                            name="trackingCode"
                            dir="ltr"
                            defaultValue={order.trackingCode ?? ""}
                            maxLength={100}
                          />
                        </Field>
                      </div>
                    </ActionForm>
                  ) : (
                    <p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-7 text-muted-foreground">
                      تغییر مرحله ارسال پس از تأیید پرداخت امکان‌پذیر است. وضعیت
                      مالی توسط فرایند تأیید درگاه تعیین می‌شود.
                    </p>
                  )}
                  {(notificationsByOrder.get(String(order._id)) ?? []).length > 0 && (
                    <div className="mt-5 rounded-xl border border-border p-3 text-xs">
                      <p className="mb-2 font-bold">وضعیت پیامک‌ها</p>
                      <div className="space-y-2">
                        {(notificationsByOrder.get(String(order._id)) ?? []).map((notification) => (
                          <div key={String(notification._id)} className="flex flex-wrap items-center justify-between gap-2">
                            <span>{notification.kind === "paid" ? "پرداخت" : notification.kind === "shipped" ? "ارسال" : "تحویل"}: {notification.status === "sent" ? "ارسال‌شده" : notification.status === "failed" ? "ناموفق" : "در صف"}</span>
                            {notification.status === "failed" && <ActionForm action={retryOrderSms}><input type="hidden" name="id" value={String(notification._id)} /><button type="submit" className="font-bold text-primary">تلاش دوباره</button></ActionForm>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </details>
          );
        })}
      </div>
      <Pagination
        page={page}
        total={total}
        path="/admin/orders"
        q={q}
        status={status}
      />
    </>
  );
}
