import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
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
import { updateOrder } from "@/app/admin/manage-actions";
import { retryOrderSms } from "@/app/admin/manage-actions";
import { SmsNotificationModel } from "@/models/SmsNotification";
import { formatToman } from "@/lib/format";
import { Package, ChevronDown, MapPin } from "lucide-react";
import type { OrderStatus, PaymentStatus } from "@/types/order";
import { Types } from "mongoose";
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
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  await connectDB();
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
  const notifications = await SmsNotificationModel.find({ orderId: { $in: orders.map((order) => order._id) } }).sort({ createdAt: -1 }).lean();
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
        {orders.map((order) => (
          <details data-mentor-record={String(order._id)}
            key={`${order._id}-${order.updatedAt}`}
            className="admin-panel group"
          >
            <summary className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Package className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold">
                  {order.address.receiverName}
                </h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")} ·{" "}
                  {order.items.length.toLocaleString("fa-IR")} کالا
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  tone={order.paymentStatus === "paid" ? "green" : "orange"}
                >
                  {paymentLabels[order.paymentStatus]}
                </Badge>
                <Badge tone="gray">{statusLabels[order.status]}</Badge>
              </div>
              <p className="w-full text-sm font-extrabold sm:w-auto">
                {formatToman(order.totalAmount)}
              </p>
              <ChevronDown className="size-4 group-open:rotate-180" />
            </summary>
            <div className="mt-5 grid gap-6 border-t border-border pt-5 lg:grid-cols-2">
              <div>
                <p className="mb-4 break-all text-xs text-muted-foreground">
                  شناسه سفارش: <bdi>{String(order._id)}</bdi>
                </p>
                <div className="space-y-3">
                  {order.items.map((item, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-background p-3 text-xs"
                    >
                      <p className="font-bold leading-6">{item.name}</p>
                      <p className="mt-1 text-muted-foreground">
                        {item.qty.toLocaleString("fa-IR")} عدد ×{" "}
                        {formatToman(item.price)}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {item.warranty}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  هزینه ارسال: {formatToman(order.shippingCost)}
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
              <div>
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
        ))}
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
