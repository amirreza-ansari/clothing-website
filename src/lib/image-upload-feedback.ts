export type ImageUploadFeedback = {
  originalBytes: number;
  optimizedBytes: number;
  savingsPercent: number;
  width?: number;
  height?: number;
  format?: string;
  targetMet?: boolean;
};

function formatBytes(bytes: number) {
  const value = bytes < 1024 ? bytes : bytes < 1024 * 1024 ? bytes / 1024 : bytes / (1024 * 1024);
  const unit = bytes < 1024 ? "بایت" : bytes < 1024 * 1024 ? "کیلوبایت" : "مگابایت";
  return `${value.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} ${unit}`;
}

export function formatImageUploadFeedback(result: ImageUploadFeedback): string {
  const sizes = `حجم اولیه: ${formatBytes(result.originalBytes)} · حجم ذخیره‌شده: ${formatBytes(result.optimizedBytes)}`;
  const details = result.width && result.height && result.format
    ? ` · ${result.format.toUpperCase()} · ${result.width.toLocaleString("fa-IR")} × ${result.height.toLocaleString("fa-IR")}`
    : "";
  const savings = result.savingsPercent > 0
    ? ` · ${result.savingsPercent.toLocaleString("fa-IR")}٪ کاهش حجم`
    : "";
  const animation = result.format === "gif"
    ? " · تصویر متحرک بدون فشرده‌سازی نگهداری شد."
    : "";
  return `${sizes}${savings}${details}${animation}`;
}
