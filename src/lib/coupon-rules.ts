import { AppError } from "@/lib/errors";

export function normalizeCouponCode(value: unknown): string {
  if (typeof value !== "string") throw new AppError("کد تخفیف معتبر نیست.");
  const code = value.normalize("NFKC").trim().toUpperCase()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632));
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
    throw new AppError("کد تخفیف باید ۳ تا ۴۰ حرف انگلیسی، عدد، خط تیره یا زیرخط باشد.");
  }
  return code;
}

export type CouponRules = {
  kind: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
};

export function validateCouponRules(coupon: CouponRules) {
  if (!["percent", "fixed"].includes(coupon.kind) ||
    !Number.isSafeInteger(coupon.value) || coupon.value < 1 || coupon.value > 1_000_000_000_000 ||
    (coupon.kind === "percent" && coupon.value > 100) ||
    !Number.isSafeInteger(coupon.minSubtotal) || coupon.minSubtotal < 0 || coupon.minSubtotal > 1_000_000_000_000 ||
    (coupon.maxDiscount !== null && (!Number.isSafeInteger(coupon.maxDiscount) || coupon.maxDiscount < 1 || coupon.maxDiscount > 1_000_000_000_000))) {
    throw new AppError("مقادیر تخفیف معتبر نیست؛ درصد باید بین ۱ تا ۱۰۰ و مبلغ‌ها عدد صحیح باشند.");
  }
  for (const date of [coupon.startsAt, coupon.expiresAt]) {
    if (date !== null && (!(date instanceof Date) || !Number.isFinite(date.getTime()))) {
      throw new AppError("تاریخ تخفیف معتبر نیست.");
    }
  }
  if (coupon.startsAt && coupon.expiresAt && coupon.startsAt >= coupon.expiresAt) {
    throw new AppError("پایان اعتبار باید پس از شروع اعتبار باشد.");
  }
}

/** Coupons apply to merchandise after product discounts, never shipping. */
export function calculateCouponDiscount(coupon: CouponRules, subtotal: number, now = new Date()) {
  validateCouponRules(coupon);
  if (!coupon.isActive || (coupon.startsAt && now < coupon.startsAt) || (coupon.expiresAt && now >= coupon.expiresAt)) {
    throw new AppError("این کد تخفیف در حال حاضر قابل استفاده نیست.");
  }
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) throw new AppError("مبلغ سبد خرید معتبر نیست.");
  if (subtotal < coupon.minSubtotal) {
    throw new AppError(`حداقل خرید برای این کد ${coupon.minSubtotal.toLocaleString("fa-IR")} تومان است.`);
  }
  const amount = coupon.kind === "percent" ? Math.floor(subtotal * coupon.value / 100) : coupon.value;
  const discount = Math.min(subtotal, amount, coupon.maxDiscount ?? subtotal);
  if (discount < 1) throw new AppError("این کد برای مبلغ سبد خرید شما تخفیفی ندارد.");
  return discount;
}
