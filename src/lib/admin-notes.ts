import { AdminInputError, safeLink, textField } from "@/lib/admin-validation";

export const defaultAdminNotes = [
  {
    _id: "service-liara", title: "لیارا — زیرساخت فروشگاه", url: "https://liara.ir/",
    body: "میزبانی سایت، پایگاه داده و فضای ذخیره‌سازی تصاویر را بررسی کنید. موجودی حساب، صورتحساب‌ها، منابع مصرفی و وضعیت پشتیبان‌گیری را کنترل کنید تا سرویس‌ها متوقف نشوند.",
  },
  {
    _id: "service-nerkh", title: "نرخ — وب‌سرویس نرخ ارز", url: "https://nerkh-api.ir/",
    body: "اعتبار و تاریخ پایان اشتراک وب‌سرویس نرخ ارز را بررسی کنید. قیمت‌گذاری پویا و محاسبه هزینه هوش مصنوعی با نرخ زنده به این سرویس وابسته‌اند؛ پس از تمدید، دریافت نرخ را در بخش قیمت‌گذاری بررسی کنید.",
  },
  {
    _id: "service-gapgpt", title: "گپ‌جی‌پی‌تی — خدمات هوش مصنوعی", url: "https://gapgpt.app/",
    body: "موجودی اعتبار، محدودیت مصرف و دسترسی کلید وب‌سرویس به مدل‌ها را بررسی کنید. دستیار خرید، تکمیل اطلاعات محصول، جستجوی تصاویر و تولید مقاله از این سرویس استفاده می‌کنند. اعتبار وب‌سرویس را جدا از اشتراک چت بررسی کنید.",
  },
  {
    _id: "service-hostiran", title: "هاست ایران — دامنه فروشگاه", url: "https://hostiran.net/",
    body: "تاریخ انقضای دامنه فروشگاه و صورتحساب تمدید را بررسی کنید. دامنه را پیش از انقضا تمدید کنید و از درست بودن اطلاعات تماس و تنظیمات نام‌سرورها مطمئن شوید.",
  },
  {
    _id: "service-zarinpal", title: "زرین‌پال — درگاه پرداخت", url: "https://www.zarinpal.com/",
    body: "وضعیت فعال بودن درگاه، اطلاعات پذیرنده، پیام‌های پنل و تسویه‌ها را بررسی کنید. پس از فعال‌سازی درگاه واقعی، صحت پرداخت و بازگشت به فروشگاه را کنترل کنید.",
  },
] as const;

export function noteDate(value: unknown): string {
  const date = textField(value ?? "", "تاریخ", 10, false);
  if (!date) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "1900-01-01" || date > "9999-12-31")
    throw new AdminInputError("تاریخ میلادی معتبر وارد کنید.");
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date)
    throw new AdminInputError("تاریخ میلادی معتبر وارد کنید.");
  return date;
}

export function validateAdminNote(data: FormData) {
  return {
    title: textField(data.get("title"), "عنوان", 160),
    body: textField(data.get("body") ?? "", "متن یادداشت", 5000, false),
    url: safeLink(data.get("url") ?? ""),
    reminderDate: noteDate(data.get("reminderDate")),
    renewalDate: noteDate(data.get("renewalDate")),
    completed: data.get("completed") === "on",
  };
}

export function tehranNoteDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function nextNoteReview(now = new Date()): string {
  const date = new Date(`${tehranNoteDate(now)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
}

export function noteNeedsAttention(note: { completed: boolean; reminderDate?: string; renewalDate?: string }, today: string) {
  return !note.completed && Boolean(
    (note.reminderDate && note.reminderDate <= today) || (note.renewalDate && note.renewalDate <= today),
  );
}
