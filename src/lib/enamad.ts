import { AdminInputError, textField } from "@/lib/admin-validation";

const reservedFilenames = new Set([
  "robots.txt", "security.txt", "ads.txt", "app-ads.txt", "humans.txt", "llms.txt",
]);

export function isEnamadVerificationFilename(value: string): boolean {
  return value.length <= 128 && /^[A-Za-z0-9_-]+\.txt$/.test(value) &&
    !reservedFilenames.has(value.toLowerCase());
}

export function validateEnamadFilename(value: unknown): string {
  const filename = textField(value ?? "", "نام فایل تأیید اینماد", 128, false);
  if (filename && !isEnamadVerificationFilename(filename)) {
    throw new AdminInputError(
      "نام فایل باید شامل حروف یا اعداد انگلیسی، خط تیره یا زیرخط و پسوند .txt باشد و از نام‌های رزروشده مانند robots.txt استفاده نکند.",
    );
  }
  return filename;
}

export function validateEnamadUrl(value: unknown): string {
  const text = textField(value ?? "", "پیوند اینماد", 2000, false);
  if (!text) return "";
  try {
    const url = new URL(text);
    if (/^https:\/\//i.test(text) && !/[\\\s\x00-\x1f\x7f]/.test(text) &&
      url.protocol === "https:" && !url.username && !url.password) {
      // Keep Enamad's query string and token exactly as supplied.
      return text;
    }
  } catch {}
  throw new AdminInputError("پیوند اینماد باید یک نشانی کامل و امن با https باشد.");
}
