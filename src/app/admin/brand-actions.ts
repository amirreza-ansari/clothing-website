"use server";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { BrandModel } from "@/models/Brand";
import { CategoryModel } from "@/models/Category";
import { migrateLegacyBrands } from "@/lib/brands";
import { brandKey } from "@/lib/brand-utils";
import { AdminInputError, textField, safeLink, numberField } from "@/lib/admin-validation";
import type { ActionResult } from "@/components/admin/ActionForm";

export async function saveBrand(_: ActionResult, data: FormData): Promise<ActionResult> {
  try {
    if (!(await isAdminRequest())) throw new AdminInputError("برای ادامه وارد حساب مدیریت شوید.");
    await migrateLegacyBrands();
    const id = String(data.get("id") ?? "");
    if (id && !Types.ObjectId.isValid(id)) throw new AdminInputError("شناسه برند معتبر نیست.");
    const existing = id ? await BrandModel.findById(id) : null;
    if (id && !existing) throw new AdminInputError("برند یافت نشد.");
    const name = existing?.name ?? textField(data.get("name"), "نام برند", 100);
    if (/[,&?/#]/.test(name)) throw new AdminInputError("نام برند نباید شامل ویرگول یا نشانه‌های پیوند باشد.");
    const categoryIds = [...new Set(data.getAll("categoryIds").map(String))];
    if (categoryIds.length > 100 || categoryIds.some((id) => !Types.ObjectId.isValid(id)) || await CategoryModel.countDocuments({ _id: { $in: categoryIds } }) !== categoryIds.length) throw new AdminInputError("دسته‌بندی برند معتبر نیست.");
    const image = safeLink(data.get("image") ?? "", true);
    if (!image) throw new AdminInputError("تصویر برند را انتخاب کنید.");
    const input = { name, key: brandKey(name), label: textField(data.get("label"), "نام نمایشی", 100), image, categoryIds,
      showOnHome: data.get("showOnHome") === "on", active: data.get("active") === "on", order: numberField(data.get("order"), "ترتیب", 0, 9999) };
    if (existing) await BrandModel.updateOne({ _id: existing._id }, { $set: input }, { runValidators: true });
    else await BrandModel.create(input);
    revalidatePath("/", "layout");
    return { success: "برند ذخیره شد و انتخاب‌های فروشگاه به‌روز شدند." };
  } catch (error) {
    if (error instanceof AdminInputError) return { error: error.message };
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "این برند قبلاً ثبت شده است." };
    return { error: "ذخیره برند ممکن نشد. دوباره تلاش کنید." };
  }
}
