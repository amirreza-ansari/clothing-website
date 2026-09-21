import "server-only";
import { randomUUID } from "node:crypto";
import type { ClientSession } from "mongoose";
import { connectDB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { resolveCoupon } from "@/lib/coupons";
import { ProductModel } from "@/models/Product";
import { OrderModel } from "@/models/Order";
import { registerPostpaidTipaxOrder, findTipaxOrderByReference } from "@/lib/services/tipax";
import { verifyZarinPalPayment } from "@/lib/zarinpal";
import type { CheckoutItemInput } from "@/lib/checkout";
import type { OrderItem } from "@/types/order";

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
  const db = await connectDB();
  return db.connection.transaction(async (session) => {
    const order = await OrderModel.findOneAndUpdate({
      _id: orderId, lifecycleVersion: 2, paymentStatus: { $ne: "paid" },
      reservationStatus: "held", reservationExpiresAt: { $lte: now },
    }, { $set: { reservationStatus: "released" } }, { session, returnDocument: "after" });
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
      order.fulfillmentStatus = sufficient ? (order.shippingMethod === "tipax" ? "pending" : "complete") : "manual";
      order.fulfillmentNote = sufficient ? null : "پرداخت تأیید شده است؛ موجودی و ارسال نیاز به بررسی دارد.";
      await order.save({ session });
    } else if (!order.zarinpalRefId) {
      // Legacy paid records may lack the receipt; repair it without repeating inventory changes.
      order.zarinpalRefId = input.refId;
      await order.save({ session });
    }
    return { alreadyPaid, orderId: order.id as string, shippingPaymentStatus: order.shippingPaymentStatus,
      trackingCode: order.trackingCode, tipaxOrderId: order.tipaxOrderId,
      needsManualTipaxBooking: order.fulfillmentStatus === "manual" };
  }, TRANSACTION_OPTIONS);
}

/** Embedded outbox: the paid transition and pending shipment commit together. */
export async function dispatchTipaxOrder(orderId: string) {
  await connectDB();
  const attempt = randomUUID();
  const order = await OrderModel.findOneAndUpdate({ _id: orderId, paymentStatus: "paid", fulfillmentStatus: "pending", reservationStatus: "consumed" },
    { $set: { fulfillmentStatus: "sending", fulfillmentStartedAt: new Date(), fulfillmentNextCheckAt: new Date(Date.now() + 5 * 60_000), fulfillmentNote: attempt } }, { returnDocument: "after" });
  if (!order) return false;
  try {
    const booking = await registerPostpaidTipaxOrder({ orderId: order.id, valueToman: order.items.reduce((sum, item) => sum + item.price * item.qty, 0), receiverName: order.address.receiverName, receiverPhone: order.address.receiverPhone,
      address: order.address.address, postalCode: order.address.postalCode, city: order.address.city,
      items: order.items.map(({ name, qty }) => ({ name, qty })) });
    await OrderModel.updateOne({ _id: order._id, fulfillmentNote: attempt, fulfillmentStatus: { $in: ["sending", "manual"] } },
      { $set: { ...booking, fulfillmentStatus: "complete", fulfillmentNote: null, fulfillmentNextCheckAt: null, shippingPaymentStatus: "POST_PAID_ON_DELIVERY" } });
  } catch {
    // No provider idempotency guarantee: an HTTP timeout may hide a successful booking.
    await OrderModel.updateOne({ _id: order._id, fulfillmentNote: attempt }, { $set: {
      fulfillmentStatus: "manual", shippingPaymentStatus: "NEEDS_MANUAL_TIPAX_BOOKING",
    } });
  }
  return true;
}

export async function reconcileTipaxOrder(orderId: string) {
  await connectDB();
  const order = await OrderModel.findOne({ _id: orderId, paymentStatus: "paid", reservationStatus: "consumed",
    fulfillmentStatus: "manual", shippingMethod: "tipax" });
  if (!order) return false;
  const booking = await findTipaxOrderByReference(orderId);
  if (!booking) return false;
  const result = await OrderModel.updateOne({ _id: order._id, fulfillmentStatus: "manual", fulfillmentNote: order.fulfillmentNote }, {
    $set: { ...booking, fulfillmentStatus: "complete", fulfillmentNote: null, fulfillmentNextCheckAt: null, shippingPaymentStatus: "POST_PAID_ON_DELIVERY" },
    $push: { fulfillmentAudit: { at: new Date(), action: "provider-lookup", providerId: booking.tipaxOrderId, note: "Recovered by secondary trace code" } },
  });
  return result.modifiedCount === 1;
}

export async function recoverPaymentsAndFulfillment() {
  await connectDB();
  const now = new Date();
  const summary = { verified: 0, released: 0, dispatched: 0, recoveredShipments: 0, errors: 0, manual: 0 };
  // Leases prevent an interrupted external request from being sent a second time.
  const stale = await OrderModel.updateMany({ fulfillmentStatus: "sending", fulfillmentStartedAt: { $lt: new Date(Date.now() - 5 * 60_000) } },
    { $set: { fulfillmentStatus: "manual", fulfillmentNextCheckAt: now, shippingPaymentStatus: "NEEDS_MANUAL_TIPAX_BOOKING" } });
  summary.manual += stale.modifiedCount;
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
  const shipments = await OrderModel.find({ paymentStatus: "paid", fulfillmentStatus: "pending", reservationStatus: "consumed" }).limit(25);
  for (const order of shipments) {
    try { if (await dispatchTipaxOrder(order.id)) summary.dispatched++; } catch { summary.errors++; }
  }
  const uncertain = await OrderModel.find({ paymentStatus: "paid", reservationStatus: "consumed", fulfillmentStatus: "manual",
    fulfillmentNextCheckAt: { $lte: now } }).sort({ fulfillmentNextCheckAt: 1 }).limit(10);
  for (const order of uncertain) {
    try {
      await OrderModel.updateOne({ _id: order._id, fulfillmentStatus: "manual" }, { $set: { fulfillmentNextCheckAt: new Date(Date.now() + 30 * 60_000) } });
      if (await reconcileTipaxOrder(order.id)) summary.recoveredShipments++;
    } catch { summary.errors++; }
  }
  return summary;
}
