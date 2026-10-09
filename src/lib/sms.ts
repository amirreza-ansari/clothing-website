import "server-only";
import { connectDB } from "@/lib/db";
import { normalizeDigits } from "@/lib/mobile";
import { kavenegarTemplate, sendTemplateSms } from "@/lib/kavenegar";
import { SmsNotificationModel } from "@/models/SmsNotification";
import { Types, type ClientSession } from "mongoose";

export type SmsOrderKind = "paid" | "shipped" | "delivered";

function publicOrderCode(orderId: string) {
  return orderId.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase();
}

export type SmsOrderSnapshot = { _id: Types.ObjectId; address: { receiverPhone: string }; totalAmount: number; trackingCode?: string | null };

export function smsPayload(kind: SmsOrderKind, order: SmsOrderSnapshot) {
  const id = publicOrderCode(String(order._id));
  const configuredTemplate = process.env[{ paid: "KAVENEGAR_ORDER_PAID_TEMPLATE", shipped: "KAVENEGAR_ORDER_SHIPPED_TEMPLATE", delivered: "KAVENEGAR_ORDER_DELIVERED_TEMPLATE" }[kind]]?.trim();
  return {
    kind,
    receptor: order.address.receiverPhone,
    template: configuredTemplate || kind,
    token: id,
    // Kavenegar token2 cannot contain spaces; the template supplies «تومان».
    ...(kind === "paid" ? { token2: String(order.totalAmount) } : {}),
    ...(kind === "shipped" ? { token2: order.trackingCode ?? "" } : {}),
  };
}

export async function enqueueOrderSms(order: SmsOrderSnapshot, kind: SmsOrderKind, session?: ClientSession) {
  const payload = smsPayload(kind, order);
  const idempotencyKey = `${String(order._id)}:${kind}`;
  const query = SmsNotificationModel.findOneAndUpdate(
    { idempotencyKey },
    { $setOnInsert: { idempotencyKey, orderId: order._id, ...payload, status: "pending", nextAttemptAt: new Date() } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  if (session) query.session(session);
  return query;
}

const RETRY_DELAYS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];

export async function processSmsOutbox(limit = 50) {
  await connectDB();
  const summary = { sent: 0, failed: 0, skipped: 0 };
  for (let index = 0; index < limit; index += 1) {
    const now = new Date();
    const notification = await SmsNotificationModel.findOneAndUpdate(
      { status: { $in: ["pending", "failed", "sending"] }, attempts: { $lt: 8 }, $and: [{ $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }] }, { $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }] }] },
      { $set: { status: "sending", leaseUntil: new Date(now.getTime() + 120_000) }, $inc: { attempts: 1 } },
      { sort: { createdAt: 1 }, returnDocument: "after" },
    ).lean();
    if (!notification) break;
    try {
      // Also repair previously queued paid notifications using the old formatted amount.
      const token2 = notification.kind === "paid" && notification.token2
        ? normalizeDigits(notification.token2).replace(/[٬,\s]/g, "").replace(/تومان$/, "")
        : notification.token2 ?? undefined;
      const result = await sendTemplateSms({ receptor: notification.receptor, template: notification.template === notification.kind ? kavenegarTemplate(notification.kind) : notification.template, token: notification.token ?? undefined, token2, token3: notification.token3 ?? undefined });
      await SmsNotificationModel.updateOne({ _id: notification._id, status: "sending" }, { $set: { status: "sent", sentAt: new Date(), providerMessageId: result.messageId ?? null, leaseUntil: null, lastError: null } });
      summary.sent += 1;
    } catch (error) {
      const delay = RETRY_DELAYS[Math.min(notification.attempts - 1, RETRY_DELAYS.length - 1)] ?? RETRY_DELAYS.at(-1)!;
      await SmsNotificationModel.updateOne({ _id: notification._id, status: "sending" }, { $set: { status: "failed", nextAttemptAt: new Date(Date.now() + delay), leaseUntil: null, lastError: error instanceof Error ? error.message.slice(0, 500) : "Kavenegar request failed." } });
      summary.failed += 1;
    }
  }
  return summary;
}

export async function retrySmsNotification(id: string) {
  await connectDB();
  return SmsNotificationModel.updateOne({ _id: id, status: "failed" }, { $set: { status: "pending", attempts: 0, nextAttemptAt: new Date(), leaseUntil: null, lastError: null } });
}
