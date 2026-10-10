import "server-only";
import type { ClientSession, Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { formatToman } from "@/lib/format";
import { AdminNotificationModel } from "@/models/AdminNotification";
import { SupportThreadModel } from "@/models/SupportThread";
import { UserModel } from "@/models/User";
import type { AdminNotificationDTO } from "@/types/admin-notification";

function dateString(value: Date | string | undefined) {
  return new Date(value ?? Date.now()).toISOString();
}

function notificationDto(notification: {
  _id: Types.ObjectId;
  type: "purchase" | "message";
  title: string;
  body: string;
  href: string;
  createdAt: Date;
  updatedAt?: Date;
}): AdminNotificationDTO {
  return {
    id: String(notification._id),
    type: notification.type,
    title: notification.title,
    body: notification.body,
    href: notification.href,
    createdAt: dateString(notification.updatedAt ?? notification.createdAt),
  };
}

export async function listAdminNotifications(limit = 30): Promise<AdminNotificationDTO[]> {
  await connectDB();
  const safeLimit = Math.max(1, Math.min(limit, 100));
  const [notifications, unreadThreads] = await Promise.all([
    AdminNotificationModel.find().sort({ updatedAt: -1, _id: -1 }).limit(safeLimit).lean(),
    SupportThreadModel.find({ unreadForAdmin: { $gt: 0 } }).sort({ lastMessageAt: -1, _id: -1 }).limit(safeLimit).lean(),
  ]);
  const result = notifications.map(notificationDto);
  const representedThreads = new Set(
    notifications.filter((notification) => notification.type === "message").map((notification) => String(notification.entityId)),
  );
  const legacyThreads = unreadThreads.filter((thread) => !representedThreads.has(String(thread._id)));
  if (legacyThreads.length) {
    const users = await UserModel.find({ _id: { $in: legacyThreads.map((thread) => thread.userId) } }).select("name").lean();
    const names = new Map(users.map((user) => [String(user._id), user.name]));
    result.push(...legacyThreads.map((thread) => ({
      id: `legacy-message-${String(thread._id)}`,
      type: "message" as const,
      title: "پیام جدید مشتری",
      body: `${names.get(String(thread.userId)) ?? "مشتری"} · ${thread.subject} · ${thread.lastMessagePreview || "پیام بدون متن"}`.slice(0, 300),
      href: `/admin/support?thread=${encodeURIComponent(String(thread._id))}`,
      createdAt: dateString(thread.lastMessageAt),
    })));
  }
  return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, safeLimit);
}

export async function createAdminPurchaseNotification(
  order: { _id: Types.ObjectId; address: { receiverName: string }; totalAmount: number },
  session?: ClientSession,
) {
  const update = {
    type: "purchase" as const,
    entityId: order._id,
    title: "خرید جدید ثبت شد",
    body: `${order.address.receiverName} · ${formatToman(order.totalAmount)}`,
    href: `/admin/orders?q=${String(order._id)}`,
  };
  await AdminNotificationModel.updateOne(
    { type: update.type, entityId: update.entityId },
    { $set: update },
    { upsert: true, ...(session ? { session } : {}) },
  );
}

export async function createAdminMessageNotification(input: {
  threadId: string;
  subject: string;
  preview: string;
}) {
  await connectDB();
  const update = {
    type: "message" as const,
    entityId: input.threadId,
    title: "پیام جدید مشتری",
    body: `${input.subject} · ${input.preview || "پیام بدون متن"}`.slice(0, 300),
    href: `/admin/support?thread=${encodeURIComponent(input.threadId)}`,
  };
  await AdminNotificationModel.updateOne(
    { type: update.type, entityId: update.entityId },
    { $set: update },
    { upsert: true },
  );
}

export async function markAdminNotificationViewed(id: string) {
  await connectDB();
  if (!/^[a-f\d]{24}$/i.test(id)) return false;
  const result = await AdminNotificationModel.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function markAdminNotificationForEntityViewed(type: "purchase" | "message", entityId: string) {
  await connectDB();
  if (!/^[a-f\d]{24}$/i.test(entityId)) return false;
  const result = await AdminNotificationModel.deleteOne({ type, entityId });
  return result.deletedCount > 0;
}
