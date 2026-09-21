"use server";

import { connectDB } from "@/lib/db";
import { resolveCheckoutItem, type CheckoutItemInput } from "@/lib/checkout";
import { resolveCoupon } from "@/lib/coupons";
import { normalizeCouponCode } from "@/lib/coupon-rules";
import { AppError, publicError } from "@/lib/errors";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { PACKAGING_FEE } from "@/lib/checkout-config";

export async function previewCoupon(code: string, items: CheckoutItemInput[]) {
  try {
    const normalized = normalizeCouponCode(code);
    if (!Array.isArray(items) || !items.length || items.length > 100) throw new AppError("سبد خرید معتبر نیست.");
    await connectDB();
    await ensureFreshDynamicProductPrices();
    const lines = await Promise.all(items.map((item) => resolveCheckoutItem(item)));
    const subtotal = lines.reduce((sum, item) => sum + item.price * item.qty, 0);
    const coupon = await resolveCoupon(normalized, subtotal);
    return { quote: { code: coupon.discountCode!, discountAmount: coupon.discountAmount, subtotal, total: subtotal - coupon.discountAmount + PACKAGING_FEE } };
  } catch (error) {
    return { error: publicError(error).error };
  }
}
