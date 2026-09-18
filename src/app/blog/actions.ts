"use server";
import { consumeCommentLimit } from "@/lib/blog/comment-limit";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { publicFilter } from "@/lib/blog/data";
import { field } from "@/lib/blog/content";
import { AdminInputError } from "@/lib/admin-validation";
import { BlogPostModel, BlogCommentModel } from "@/models/Blog";
import type { ActionResult } from "@/components/admin/ActionForm";
export async function submitBlogComment(
  _: ActionResult,
  data: FormData,
): Promise<ActionResult> {
  const success = {
    success: "دیدگاه شما دریافت شد و پس از تأیید نمایش داده می‌شود.",
  };
  try {
    if (data.get("website")) return success;
    const name = field(data.get("name"), 100, true),
      text = field(data.get("text"), 3000, true),
      email = field(String(data.get("email") ?? ""), 254);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new AdminInputError("ایمیل معتبر وارد کنید.");
    await connectDB();
    const post = await BlogPostModel.findOne({
      _id: String(data.get("postId")),
      ...publicFilter(),
      commentsEnabled: true,
    }).lean();
    if (!post)
      throw new AdminInputError(
        "امکان ارسال دیدگاه برای این مقاله وجود ندارد.",
      );
    const h = await headers();
    // Trust only the rightmost hop supplied by the deployment reverse proxy.
    const address =
      h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      h.get("x-real-ip") ||
      "unknown";
    const permit = await consumeCommentLimit(address);
    if (!permit)
      throw new AdminInputError(
        "تعداد دیدگاه‌ها بیش از حد مجاز است؛ چند دقیقه دیگر تلاش کنید.",
      );
    await BlogCommentModel.create({
      postId: String(post._id),
      name,
      text,
      email,
      status: "pending",
    });
    revalidatePath(`/blog/${post.slug}`);
    return success;
  } catch (e) {
    return {
      error:
        e instanceof AdminInputError
          ? e.message
          : "ارسال دیدگاه ممکن نشد. کمی بعد دوباره تلاش کنید.",
    };
  }
}
