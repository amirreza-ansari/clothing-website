"use server";

import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { AppError, publicError } from "@/lib/errors";
import { normalizeCouponCode, validateCouponRules, type CouponRules } from "@/lib/coupon-rules";
import { CouponModel } from "@/models/Coupon";
import type { ActionResult } from "@/components/admin/ActionForm";

function couponDate(value: FormDataEntryValue | null, end: boolean) {
  if (value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new AppError("تاریخ معتبر نیست.");
  const date = new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}+03:30`);
  if (!Number.isFinite(date.getTime()) || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(date) !== value) {
    throw new AppError("تاریخ معتبر نیست.");
  }
  return date;
}

export async function saveCoupon(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    if (!(await isAdminRequest())) throw new AppError("برای ادامه وارد حساب مدیریت شوید.", 401);
    const id = data.get("id");
    if (id && (typeof id !== "string" || !Types.ObjectId.isValid(id))) throw new AppError("شناسه معتبر نیست.");
    const rules: CouponRules = {
      kind: String(data.get("kind")) as CouponRules["kind"],
      value: Number(data.get("value")),
      minSubtotal: Number(data.get("minSubtotal") || 0),
      maxDiscount: data.get("maxDiscount") ? Number(data.get("maxDiscount")) : null,
      startsAt: couponDate(data.get("startsAt"), false),
      expiresAt: couponDate(data.get("expiresAt"), true),
      isActive: data.get("isActive") === "on",
    };
    const code = normalizeCouponCode(data.get("code"));
    validateCouponRules(rules);
    await connectDB();
    // autoIndex is disabled; enforce uniqueness before the first/concurrent save.
    await CouponModel.createIndexes();
    if (id) {
      if (!await CouponModel.findByIdAndUpdate(id, { $set: { code, ...rules } }, { runValidators: true })) {
        throw new AppError("کد تخفیف یافت نشد.", 404);
      }
    } else {
      await CouponModel.create({ code, ...rules });
    }
    revalidatePath("/admin/coupons");
    return { success: "کد تخفیف ذخیره شد." };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return { error: "این کد تخفیف قبلاً ثبت شده است." };
    }
    return { error: publicError(error).error };
  }
}
