import "server-only";
import { connectDB } from "@/lib/db";
import { deleteStorageObject, uploadSupportAttachment, type UploadedStorageObject } from "@/lib/storage-helper";
import { getImageOptimizationSettings } from "@/lib/image-optimization";
import { OrderModel } from "@/models/Order";
import { SupportMessageModel } from "@/models/SupportMessage";
import { SupportThreadModel } from "@/models/SupportThread";
import { UserModel } from "@/models/User";
import type { SupportAttachmentDTO, SupportMessageDTO, SupportOrderOption, SupportThreadDTO } from "@/types/support";
import type { ParsedSupportMessage } from "@/lib/support-validation";
import { createAdminMessageNotification, markAdminNotificationForEntityViewed } from "@/lib/admin-notifications";

export type SupportViewer = { type: "user"; userId: string } | { type: "admin" };

function dateString(value: Date | string | undefined): string {
  return new Date(value ?? Date.now()).toISOString();
}

function attachmentDto(value: { key: string; url: string; name: string; contentType: string; size: number }): SupportAttachmentDTO {
  return { key: value.key, url: value.url, name: value.name, contentType: value.contentType, size: value.size };
}

export async function uploadSupportFiles(files: File[]): Promise<UploadedStorageObject[]> {
  if (!files.length) return [];
  const settings = await getImageOptimizationSettings();
  const uploaded: UploadedStorageObject[] = [];
  try {
    for (const file of files) uploaded.push(await uploadSupportAttachment(file, settings));
    return uploaded;
  } catch (error) {
    await Promise.allSettled(uploaded.map((file) => deleteStorageObject(file.key, ["support/"])));
    throw error;
  }
}

async function assertOrderBelongsToUser(orderId: string | null, userId: string) {
  if (!orderId) return null;
  return OrderModel.findOne({ _id: orderId, userId }).select("_id items totalAmount createdAt").lean();
}

export async function getCustomerOrderOptions(userId: string): Promise<SupportOrderOption[]> {
  await connectDB();
  const orders = await OrderModel.find({ userId }).select("_id items totalAmount createdAt").sort({ createdAt: -1 }).limit(30).lean();
  return orders.map((order) => ({ id: String(order._id), label: `سفارش ${String(order._id).slice(-8).toUpperCase()}`, totalAmount: order.totalAmount, createdAt: dateString(order.createdAt), items: order.items.map((item) => item.name) }));
}

async function userMapForThreads(threads: Array<{ userId: unknown }>) {
  const ids = [...new Set(threads.map((thread) => String(thread.userId)))];
  const users = await UserModel.find({ _id: { $in: ids } }).select("name mobileNumber").lean();
  return new Map(users.map((user) => [String(user._id), { name: user.name, mobile: user.mobileNumber }]));
}

export async function listSupportThreads(viewer: SupportViewer, options: { status?: string; q?: string } = {}): Promise<SupportThreadDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = viewer.type === "user" ? { userId: viewer.userId } : {};
  if (["open", "pending", "closed"].includes(options.status ?? "")) filter.status = options.status;
  const q = options.q?.trim().slice(0, 100);
  if (viewer.type === "admin" && q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const matchingUsers = await UserModel.find({ $or: [{ name: regex }, { mobileNumber: regex }] }).select("_id").limit(500).lean();
    filter.$or = [{ subject: regex }, { lastMessagePreview: regex }, { userId: { $in: matchingUsers.map((user) => user._id) } }];
  }
  const threads = await SupportThreadModel.find(filter).sort({ lastMessageAt: -1, _id: -1 }).limit(viewer.type === "admin" ? 100 : 50).lean();
  const userMap = await userMapForThreads(threads);
  return threads.map((thread) => {
    const user = userMap.get(String(thread.userId));
    return {
      id: String(thread._id), userId: String(thread.userId), customerName: user?.name ?? "مشتری", customerMobile: user?.mobile ?? "",
      subject: thread.subject, category: thread.category as SupportThreadDTO["category"], priority: thread.priority as SupportThreadDTO["priority"], status: thread.status as SupportThreadDTO["status"], orderId: thread.orderId ? String(thread.orderId) : null,
      lastMessageAt: dateString(thread.lastMessageAt), lastMessagePreview: thread.lastMessagePreview, unreadForAdmin: thread.unreadForAdmin, unreadForUser: thread.unreadForUser, createdAt: dateString(thread.createdAt),
    };
  });
}

async function getThreadForViewer(threadId: string, viewer: SupportViewer) {
  const thread = await SupportThreadModel.findOne({ _id: threadId, ...(viewer.type === "user" ? { userId: viewer.userId } : {}) }).lean();
  if (!thread) return null;
  const user = await UserModel.findById(thread.userId).select("name mobileNumber").lean();
  return { thread, user };
}

export async function getSupportThread(threadId: string, viewer: SupportViewer) {
  await connectDB();
  const found = await getThreadForViewer(threadId, viewer);
  if (!found) return null;
  await SupportThreadModel.updateOne({ _id: threadId }, viewer.type === "admin" ? { $set: { unreadForAdmin: 0 } } : { $set: { unreadForUser: 0 } });
  if (viewer.type === "admin") await markAdminNotificationForEntityViewed("message", threadId);
  const messages = await SupportMessageModel.find({ threadId }).sort({ createdAt: 1, _id: 1 }).lean();
  const dtos: SupportMessageDTO[] = messages.map((message) => ({ id: String(message._id), threadId: String(message.threadId), senderType: message.senderType as "user" | "admin", senderLabel: message.senderType === "admin" ? "پشتیبانی لپ ایران" : found.user?.name ?? "مشتری", body: message.body, attachments: message.attachments.map(attachmentDto), orderId: message.orderId ? String(message.orderId) : null, createdAt: dateString(message.createdAt) }));
  return { thread: { id: String(found.thread._id), userId: String(found.thread.userId), customerName: found.user?.name ?? "مشتری", customerMobile: found.user?.mobileNumber ?? "", subject: found.thread.subject, category: found.thread.category as SupportThreadDTO["category"], priority: found.thread.priority as SupportThreadDTO["priority"], status: found.thread.status as SupportThreadDTO["status"], orderId: found.thread.orderId ? String(found.thread.orderId) : null, lastMessageAt: dateString(found.thread.lastMessageAt), lastMessagePreview: found.thread.lastMessagePreview, unreadForAdmin: 0, unreadForUser: 0, createdAt: dateString(found.thread.createdAt) }, messages: dtos, orders: await getCustomerOrderOptions(String(found.thread.userId)) };
}

export async function createSupportThread(userId: string, input: ParsedSupportMessage) {
  await connectDB();
  const order = await assertOrderBelongsToUser(input.orderId, userId);
  if (input.orderId && !order) throw new Error("سفارش انتخاب‌شده متعلق به حساب شما نیست.");
  const files = await uploadSupportFiles(input.files);
  try {
    const thread = await SupportThreadModel.create({ userId, subject: input.subject, category: input.category, priority: input.priority, status: "open", orderId: input.orderId, lastMessageAt: new Date(), lastMessagePreview: input.body || (files.length ? "پیوست ارسال شد" : "سفارش مرتبط شد"), lastSenderType: "user", unreadForAdmin: 1, unreadForUser: 0 });
    await SupportMessageModel.create({ threadId: thread._id, senderType: "user", senderUserId: userId, body: input.body, orderId: order?._id ?? null, attachments: files.map(attachmentDto) });
    try {
      await createAdminMessageNotification({ threadId: String(thread._id), subject: thread.subject, preview: thread.lastMessagePreview });
    } catch {
      // Notification delivery must not make a customer's support message fail.
    }
    return String(thread._id);
  } catch (error) {
    await Promise.allSettled(files.map((file) => deleteStorageObject(file.key, ["support/"])));
    throw error;
  }
}

export async function sendSupportMessage(threadId: string, viewer: SupportViewer, input: ParsedSupportMessage) {
  await connectDB();
  const found = await getThreadForViewer(threadId, viewer);
  if (!found) throw new Error("گفت‌وگو پیدا نشد.");
  if (viewer.type === "admin" && found.thread.status === "closed") throw new Error("این تیکت بسته شده است؛ ابتدا آن را بازگشایی کنید.");
  const order = viewer.type === "user" ? await assertOrderBelongsToUser(input.orderId, viewer.userId) : input.orderId ? await OrderModel.findById(input.orderId).select("_id").lean() : null;
  if (input.orderId && !order) throw new Error("سفارش انتخاب‌شده معتبر نیست.");
  const files = await uploadSupportFiles(input.files);
  try {
    await SupportMessageModel.create({ threadId, senderType: viewer.type, senderUserId: viewer.type === "user" ? viewer.userId : null, body: input.body, orderId: order?._id ?? null, attachments: files.map(attachmentDto) });
    await SupportThreadModel.updateOne({ _id: threadId }, { $set: { lastMessageAt: new Date(), lastMessagePreview: input.body || (files.length ? "پیوست ارسال شد" : "سفارش مرتبط شد"), lastSenderType: viewer.type, ...(viewer.type === "user" ? { status: "open", closedAt: null, closedBy: null } : { status: "pending" }) }, $inc: viewer.type === "user" ? { unreadForAdmin: 1 } : { unreadForUser: 1 } });
    if (viewer.type === "user") {
      try {
        await createAdminMessageNotification({ threadId, subject: found.thread.subject, preview: input.body || (files.length ? "پیوست ارسال شد" : "سفارش مرتبط شد") });
      } catch {
        // Notification delivery must not make a customer's support message fail.
      }
    }
  } catch (error) {
    await Promise.allSettled(files.map((file) => deleteStorageObject(file.key, ["support/"])));
    throw error;
  }
}

export async function updateSupportThread(threadId: string, action: "close" | "reopen") {
  await connectDB();
  const update = action === "close" ? { status: "closed", closedAt: new Date(), closedBy: "admin" } : { status: "open", closedAt: null, closedBy: null };
  const result = await SupportThreadModel.updateOne({ _id: threadId }, { $set: update });
  if (!result.matchedCount) throw new Error("گفت‌وگو پیدا نشد.");
}

export async function deleteSupportMessage(threadId: string, messageId: string) {
  await connectDB();
  const message = await SupportMessageModel.findOne({ _id: messageId, threadId }).lean();
  if (!message) throw new Error("پیام پیدا نشد.");
  for (const attachment of message.attachments) await deleteStorageObject(attachment.key, ["support/"]);
  await SupportMessageModel.deleteOne({ _id: messageId });
  const latest = await SupportMessageModel.findOne({ threadId }).sort({ createdAt: -1, _id: -1 }).lean();
  await SupportThreadModel.updateOne({ _id: threadId }, { $set: { lastMessageAt: latest?.createdAt ?? new Date(), lastMessagePreview: latest?.body || (latest?.attachments?.length ? "پیوست ارسال شد" : ""), lastSenderType: latest?.senderType ?? "user" } });
}
