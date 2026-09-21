"use server";

import { revalidatePath } from "next/cache";
import { getSessionUserId } from "@/lib/auth";
import { submitProductReview } from "@/lib/reviews";
import { publicError } from "@/lib/errors";

export async function submitReview(_: { error?: string; success?: string }, data: FormData): Promise<{ error?: string; success?: string }> {
  try {
    const slug = await submitProductReview(await getSessionUserId(), {
      productId: data.get("productId"), rating: Number(data.get("rating")), comment: data.get("comment"),
    });
    revalidatePath(`/product/${slug}`);
    revalidatePath("/admin/reviews");
    revalidatePath("/admin/overview");
    return { success: "دیدگاه شما ثبت شد و پس از تأیید مدیر منتشر می‌شود." };
  } catch (error) {
    return { error: publicError(error).error };
  }
}
