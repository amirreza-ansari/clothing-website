"use server";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { SiteContentModel } from "@/models/SiteContent";
import { defaultSiteContent } from "@/lib/site-defaults";
import { validateSiteSection } from "@/lib/site-validation";
import { AdminInputError } from "@/lib/admin-validation";
import type { ActionResult } from "@/components/admin/ActionForm";
export async function saveSiteContent(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    if (!(await isAdminRequest()))
      throw new AdminInputError("برای ادامه وارد حساب مدیریت شوید.");
    if (data.get("scope") === "articles") throw new AdminInputError("مقاله‌ها را در بخش وبلاگ مدیریت کنید.");
    if (data.get("scope") === "brands") throw new AdminInputError("برندها را در بخش مدیریت برندها ویرایش کنید.");
    const raw = String(data.get("payload") ?? "");
    if (raw.length > 600000)
      throw new AdminInputError("حجم محتوا بیش از حد مجاز است.");
    const update = validateSiteSection(
      String(data.get("scope")),
      JSON.parse(raw),
    );
    await connectDB();
    await SiteContentModel.updateOne(
      { _id: "storefront" },
      { $setOnInsert: { key: "storefront", content: defaultSiteContent } },
      { upsert: true },
    );
    const fields = Object.fromEntries(
      Object.entries(update).map(([key, value]) => [`content.${key}`, value]),
    );
    await SiteContentModel.updateOne({ _id: "storefront" }, { $set: fields });
    revalidatePath("/", "layout");
    return { success: "تغییرات ذخیره و در فروشگاه منتشر شد." };
  } catch (e) {
    if (e instanceof AdminInputError) return { error: e.message };
    if (e instanceof SyntaxError) return { error: "ساختار محتوا معتبر نیست." };
    return { error: "ذخیره محتوا ممکن نشد. اتصال پایگاه داده را بررسی کنید." };
  }
}
