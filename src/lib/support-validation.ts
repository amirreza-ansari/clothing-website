import { Types } from "mongoose";
import { ProductImageError } from "@/lib/storage-helper";
import { SUPPORT_CATEGORIES, SUPPORT_PRIORITIES, type SupportCategory, type SupportPriority } from "@/types/support";

export const SUPPORT_BODY_MAX = 5000;
export const SUPPORT_SUBJECT_MAX = 160;
export const SUPPORT_MAX_ATTACHMENTS = 5;
export const SUPPORT_MAX_TOTAL_FILE_BYTES = 25 * 1024 * 1024;

export type ParsedSupportMessage = {
  body: string;
  orderId: string | null;
  subject?: string;
  category?: SupportCategory;
  priority?: SupportPriority;
  files: File[];
};

function text(value: FormDataEntryValue | null, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function parseSupportMessageFormData(formData: FormData, creating = false): ParsedSupportMessage {
  const body = text(formData.get("body"), SUPPORT_BODY_MAX);
  const orderIdValue = text(formData.get("orderId"), 40);
  const orderId = orderIdValue && Types.ObjectId.isValid(orderIdValue) ? orderIdValue : null;
  const subject = text(formData.get("subject"), SUPPORT_SUBJECT_MAX);
  const categoryValue = text(formData.get("category"), 20);
  const priorityValue = text(formData.get("priority"), 20);
  const category = SUPPORT_CATEGORIES.includes(categoryValue as SupportCategory) ? categoryValue as SupportCategory : "other";
  const priority = SUPPORT_PRIORITIES.includes(priorityValue as SupportPriority) ? priorityValue as SupportPriority : "normal";
  const files = formData.getAll("files").filter((value): value is File => typeof value !== "string" && typeof (value as File).arrayBuffer === "function");
  if (files.length > SUPPORT_MAX_ATTACHMENTS) throw new ProductImageError("حداکثر ۵ فایل را می‌توانید در یک پیام ارسال کنید.");
  if (files.reduce((total, file) => total + file.size, 0) > SUPPORT_MAX_TOTAL_FILE_BYTES) throw new ProductImageError("حجم مجموع فایل‌های یک پیام نباید بیشتر از ۲۵ مگابایت باشد.");
  if (creating && !subject) throw new ProductImageError("موضوع تیکت را وارد کنید.");
  if (!body && !files.length && !orderId) throw new ProductImageError("متن پیام، فایل یا سفارش مرتبط را اضافه کنید.");
  return { body, orderId, ...(creating ? { subject, category, priority } : {}), files };
}
