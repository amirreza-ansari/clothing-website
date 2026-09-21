import "server-only";
import type { ClientSession } from "mongoose";
import { CouponModel } from "@/models/Coupon";
import { calculateCouponDiscount, normalizeCouponCode } from "@/lib/coupon-rules";
import { AppError } from "@/lib/errors";

export async function resolveCoupon(value: unknown, subtotal: number, session?: ClientSession) {
  if (value == null || value === "" || (typeof value === "string" && !value.trim())) {
    return { couponId: null, discountCode: null, discountAmount: 0 };
  }
  const code = normalizeCouponCode(value);
  const query = CouponModel.findOne({ code });
  if (session) query.session(session);
  const coupon = await query.lean();
  if (!coupon) throw new AppError("کد تخفیف یافت نشد.");
  return {
    couponId: coupon._id,
    discountCode: coupon.code,
    discountAmount: calculateCouponDiscount({ ...coupon, maxDiscount: coupon.maxDiscount ?? null, startsAt: coupon.startsAt ?? null, expiresAt: coupon.expiresAt ?? null }, subtotal),
  };
}
