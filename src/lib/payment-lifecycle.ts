import "server-only";
import type { ClientSession } from "mongoose";
import { connectDB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { resolveCoupon } from "@/lib/coupons";
import { ProductModel } from "@/models/Product";
import { OrderModel } from "@/models/Order";
import { verifyZarinPalPayment } from "@/lib/zarinpal";
import type { CheckoutItemInput } from "@/lib/checkout";
import type { OrderItem } from "@/types/order";
import { enqueueOrderSms } from "@/lib/sms";
import { createAdminPurchaseNotification } from "@/lib/admin-notifications";

export const availableStockExpression = { $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] };
const HOLD_MS = 30 * 60_000;
const TRANSACTION_OPTIONS = { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" }, readPreference: "primary" } as const;

export function aggregateQuantities(items: Array<{ productId: string; qty: number }>) {
  const quantities = new Map<string, number>();
  for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.qty);
  return [...quantities].sort(([a], [b]) => a.localeCompare(b));
}

export async function reserveOrder(
  inputs: CheckoutItemInput[],
  resolve: (input: CheckoutItemInput, session: ClientSession) => Promise<OrderItem>,
  snapshot: Record<string, unknown> & { shippingCost: number },
) {
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    // MongoDB does not support parallel operations in one transaction.
    const items: OrderItem[] = [];
    for (const input of inputs) items.push(await resolve(input, session));
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const coupon = await resolveCoupon(snapshot.discountCode, subtotal, session);
    for (const [productId, qty] of aggregateQuantities(items)) {
      const result = await ProductModel.updateOne(
        { _id: productId, $expr: { $gte: [availableStockExpression, qty] } },
        { $inc: { reservedStock: qty } }, { session },
      );
      if (result.modifiedCount !== 1) throw new AppError("موجودی یکی از کالاهای سبد خرید کافی نیست.", 409);
    }
    const [order] = await OrderModel.create([{
      ...snapshot, ...coupon, items, totalAmount: subtotal - coupon.discountAmount + snapshot.shippingCost,
      lifecycleVersion: 2, reservationStatus: "held", reservationExpiresAt: new Date(Date.now() + HOLD_MS),
      paymentNextCheckAt: new Date(Date.now() + 60_000),
    }], { session });
    return order;
  }, TRANSACTION_OPTIONS);
}

export async function releaseExpiredReservation(orderId: string, now = new Date()) {
  return releaseReservation(orderId, { kind: "expired", now });
}

/** No payment link was issued, so a failed initiation need not hold inventory. */
export async function releaseFailedPaymentReservation(orderId: string) {
  return releaseReservation(orderId, { kind: "unstarted" });
}

async function releaseReservation(orderId: string, reason: { kind: "expired"; now: Date } | { kind: "unstarted" }) {
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const order = await OrderModel.findOneAndUpdate({
      _id: orderId, lifecycleVersion: 2, paymentStatus: { $ne: "paid" },
      reservationStatus: "held",
      ...(reason.kind === "expired" ? { reservationExpiresAt: { $lte: reason.now } } : { zarinpalAuthority: null }),
    }, { $set: { reservationStatus: "released",
      ...(reason.kind === "unstarted" ? { paymentStatus: "failed", paymentNextCheckAt: null } : {}),
    } }, { session, returnDocument: "after" });
    if (!order) return false;
    for (const [productId, qty] of aggregateQuantities(order.items)) {
      const result = await ProductModel.updateOne({ _id: productId, reservedStock: { $gte: qty } },
        { $inc: { reservedStock: -qty } }, { session });
      if (result.modifiedCount !== 1) throw new Error("Reservation inventory invariant violated.");
    }
    return true;
  }, TRANSACTION_OPTIONS);
}

export async function markOrderPaidAfterZarinPal(input: { orderId: string; authority: string; refId: string | null }) {
  if (!input.refId) throw new AppError("شناسه تأیید پرداخت دریافت نشد. پرداخت دوباره بررسی می‌شود.", 502);
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const order = await OrderModel.findOne({ _id: input.orderId, zarinpalAuthority: input.authority }).session(session);
    if (!order) throw new AppError("سفارش مرتبط با پرداخت یافت نشد.", 404);
    const alreadyPaid = order.paymentStatus === "paid";
    if (!alreadyPaid) {
      const quantities = aggregateQuantities(order.items);
      const held = order.lifecycleVersion === 2 && order.reservationStatus === "held";
      // Legacy unpaid orders have no reservations. Reacquire inventory for late payments.
      let sufficient = true;
      for (const [productId, qty] of quantities) {
        const product = await ProductModel.findOne({ _id: productId,
          ...(held ? { stock: { $gte: qty }, reservedStock: { $gte: qty } } : { $expr: { $gte: [availableStockExpression, qty] } }),
        }).session(session);
        if (!product) sufficient = false;
      }
      if (sufficient) {
        for (const [productId, qty] of quantities) {
          await ProductModel.updateOne({ _id: productId }, { $inc: { stock: -qty, ...(held ? { reservedStock: -qty } : {}) } }, { session });
        }
      }
      order.lifecycleVersion = 2;
      order.paymentStatus = "paid";
      order.zarinpalRefId = input.refId;
      order.paymentNextCheckAt = null;
      order.paymentReviewRequired = !sufficient;
      order.reservationStatus = sufficient ? "consumed" : "manual";
      order.fulfillmentStatus = sufficient ? "pending" : "manual";
      order.shippingPaymentStatus = order.shippingMethod === "tipax" ? "POST_PAID_ON_DELIVERY" : null;
      order.fulfillmentNote = sufficient ? null : "پرداخت تأیید شده است؛ موجودی و ارسال نیاز به بررسی دارد.";
      await order.save({ session });
      await createAdminPurchaseNotification(order, session);
      await enqueueOrderSms(order, "paid", session);
    } else if (!order.zarinpalRefId) {
      // Legacy paid records may lack the receipt; repair it without repeating inventory changes.
      order.zarinpalRefId = input.refId;
      await order.save({ session });
    }
    return { alreadyPaid, orderId: order.id as string, shippingPaymentStatus: order.shippingPaymentStatus,
      trackingCode: order.trackingCode };
  }, TRANSACTION_OPTIONS);
}

/** Recover payments and release inventory holds; shipping is handled by the shop. */
export async function recoverPayments() {
  await connectDB();
  const now = new Date();
  const summary = { verified: 0, released: 0, errors: 0 };
  const candidates = await OrderModel.find({ lifecycleVersion: 2, paymentStatus: { $ne: "paid" },
    paymentNextCheckAt: { $lte: now }, paymentReviewRequired: false }).sort({ paymentNextCheckAt: 1 }).limit(25);
  for (const order of candidates) {
    try {
      await OrderModel.updateOne({ _id: order._id, paymentStatus: { $ne: "paid" } },
        { $set: { paymentNextCheckAt: new Date(Date.now() + 5 * 60_000) } });
      if (order.zarinpalAuthority) {
        const verification = await verifyZarinPalPayment({ amount: order.totalAmount, authority: order.zarinpalAuthority });
        if (verification.ok) {
          await markOrderPaidAfterZarinPal({ orderId: order.id, authority: order.zarinpalAuthority, refId: verification.refId });
          summary.verified++;
        }
      }
      if (Date.now() - order.createdAt.getTime() > 7 * 24 * 60 * 60_000) {
        await OrderModel.updateOne({ _id: order._id, paymentStatus: { $ne: "paid" } }, { $set: { paymentReviewRequired: true } });
      }
    } catch { summary.errors++; }
  }
  const expired = await OrderModel.find({ lifecycleVersion: 2, paymentStatus: { $ne: "paid" }, reservationStatus: "held", reservationExpiresAt: { $lte: now } }).limit(100);
  for (const order of expired) {
    try { if (await releaseExpiredReservation(order.id, now)) summary.released++; } catch { summary.errors++; }
  }
  return summary;
}
