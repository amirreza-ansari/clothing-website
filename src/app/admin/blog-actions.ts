"use server";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { connectDB } from "@/lib/db";
import { AdminInputError, slugField } from "@/lib/admin-validation";
import {
  field,
  publicationMessage,
  validatePost,
  validateSettings,
} from "@/lib/blog/content";
import {
  BlogPostModel,
  BlogCategoryModel,
  BlogCommentModel,
} from "@/models/Blog";
import { SiteContentModel } from "@/models/SiteContent";
import { defaultSiteContent } from "@/lib/site-defaults";
import { serializePost } from "@/lib/blog/data";
import { migrateBlog } from "@/lib/blog/migrate";
import type { BlogStatus } from "@/types/blog";
import type { ActionResult } from "@/components/admin/ActionForm";
async function admin() {
  if (!(await isAdminRequest()))
    throw new AdminInputError("برای ادامه وارد حساب مدیریت شوید.");
  await connectDB();
}
function payload(data: FormData) {
  const text = String(data.get("payload") ?? "");
  if (text.length > 500000)
    throw new AdminInputError("حجم محتوا بیش از حد مجاز است.");
  return JSON.parse(text);
}
function errorResult(e: unknown): ActionResult {
  if (e instanceof AdminInputError) return { error: e.message };
  if (typeof e === "object" && e && "code" in e && e.code === 11000)
    return { error: "این نامک قبلاً استفاده شده است؛ نام دیگری انتخاب کنید." };
  return {
    error: "ذخیره انجام نشد. اطلاعات و اتصال پایگاه داده را بررسی کنید.",
  };
}
function refresh() {
  revalidatePath("/blog", "layout");
  revalidatePath("/admin/blog", "layout");
  revalidatePath("/sitemap.xml");
}
export async function saveBlogPost(
  _: ActionResult,
  data: FormData,
): Promise<
  ActionResult & {
    id?: string;
    slug?: string;
    version?: string;
    publishAt?: string;
    status?: BlogStatus;
  }
> {
  try {
    await admin();
    // Prepare legacy articles and indexes before accepting the first new post.
    // Completed migrations are a read-only no-op on subsequent saves.
    await migrateBlog();
    const raw = payload(data);
    if (data.get("intent") === "publish") {
      raw.status = "published";
      raw.publishAt = "";
    }
    const id = String(data.get("id") ?? "");
    const current = id ? await BlogPostModel.findById(id) : null;
    if (id && !current) throw new AdminInputError("مقاله یافت نشد.");
    const input = validatePost(
      raw,
      current ? serializePost(current.toObject()) : undefined,
    );
    if (
      input.categoryId &&
      !(await BlogCategoryModel.exists({ _id: input.categoryId }))
    )
      throw new AdminInputError("دسته‌بندی وجود ندارد.");
    if (id) {
      if (String(data.get("version")) !== current.updatedAt.toISOString())
        throw new AdminInputError(
          "این مقاله در پنجره دیگری تغییر کرده است. صفحه را تازه کنید.",
        );
      const result = await BlogPostModel.findOneAndUpdate(
        { _id: id, updatedAt: current.updatedAt },
        { $set: input, $addToSet: { slugs: input.slug } },
        { returnDocument: "after" },
      );
      if (!result)
        throw new AdminInputError("مقاله تغییر کرده است. صفحه را تازه کنید.");
      refresh();
      return {
        success: `مقاله ذخیره شد. ${publicationMessage({ status: result.status as BlogStatus, publishAt: result.publishAt?.toISOString() ?? "" })}`,
        id,
        slug: result.slug,
        version: result.updatedAt.toISOString(),
        publishAt: result.publishAt?.toISOString() ?? "",
        status: result.status as BlogStatus,
      };
    }
    const created = await BlogPostModel.create({
      ...input,
      slugs: [input.slug],
    });
    refresh();
    return {
      success: `مقاله ساخته شد. ${publicationMessage({ status: created.status as BlogStatus, publishAt: created.publishAt?.toISOString() ?? "" })}`,
      id: String(created._id),
      slug: created.slug,
      version: created.updatedAt.toISOString(),
      publishAt: created.publishAt?.toISOString() ?? "",
      status: created.status as BlogStatus,
    };
  } catch (e) {
    return errorResult(e);
  }
}
export async function changePostStatus(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await admin();
    const status = String(data.get("status"));
    if (!["draft", "trash"].includes(status))
      throw new AdminInputError("وضعیت معتبر نیست.");
    const version = new Date(String(data.get("version") ?? ""));
    if (!Number.isFinite(version.getTime()))
      throw new AdminInputError("نسخه مقاله معتبر نیست. صفحه را تازه کنید.");
    const result = await BlogPostModel.updateOne(
      { _id: String(data.get("id")), updatedAt: version },
      { $set: { status } },
    );
    if (!result.matchedCount)
      throw new AdminInputError(
        "مقاله تغییر کرده یا حذف شده است. صفحه را تازه کنید.",
      );
    refresh();
    return {
      success:
        status === "trash"
          ? "مقاله به زباله‌دان منتقل شد."
          : "مقاله به پیش‌نویس منتقل شد.",
    };
  } catch (e) {
    return errorResult(e);
  }
}
export async function saveBlogCategory(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await admin();
    const id = String(data.get("id") ?? "");
    if (data.get("delete") === "yes") {
      if (await BlogPostModel.exists({ categoryId: id }))
        throw new AdminInputError(
          "ابتدا دسته‌بندی مقاله‌های این دسته را تغییر دهید.",
        );
      await BlogCategoryModel.deleteOne({ _id: id });
    } else {
      const input = {
        name: field(data.get("name"), 100, true),
        slug: slugField(data.get("slug")),
      };
      if (id) await BlogCategoryModel.updateOne({ _id: id }, { $set: input });
      else await BlogCategoryModel.create(input);
    }
    refresh();
    return { success: "دسته‌بندی به‌روز شد." };
  } catch (e) {
    return errorResult(e);
  }
}
export async function saveBlogSettings(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await admin();
    const settings = validateSettings(payload(data));
    await SiteContentModel.updateOne(
      { _id: "storefront" },
      { $setOnInsert: { key: "storefront", content: defaultSiteContent } },
      { upsert: true },
    );
    await SiteContentModel.updateOne(
      { _id: "storefront" },
      { $set: { "content.blog": settings } },
    );
    refresh();
    return { success: "تنظیمات وبلاگ ذخیره شد." };
  } catch (e) {
    return errorResult(e);
  }
}
export async function moderateBlogComment(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  try {
    await admin();
    const id = String(data.get("id"));
    const status = String(data.get("status"));
    if (status === "delete") await BlogCommentModel.deleteOne({ _id: id });
    else {
      if (!["approved", "rejected", "pending"].includes(status))
        throw new AdminInputError("وضعیت دیدگاه معتبر نیست.");
      await BlogCommentModel.updateOne(
        { _id: id },
        {
          $set: { status, reply: field(String(data.get("reply") ?? ""), 3000) },
        },
      );
    }
    refresh();
    return { success: "دیدگاه به‌روز شد." };
  } catch (e) {
    return errorResult(e);
  }
}
