"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { toggleFavoriteProduct } from "@/lib/favorites";

export type FavoriteToggleResult = {
  isFavorite: boolean;
  error?: string;
};

export async function toggleFavorite(
  productId: string,
): Promise<FavoriteToggleResult> {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  try {
    const isFavorite = await toggleFavoriteProduct(userId, productId);

    revalidatePath("/favorites");
    refresh();

    return { isFavorite };
  } catch (error) {
    console.error("Favorite toggle failed", error);
    return {
      isFavorite: false,
      error:
        error instanceof Error
          ? error.message
          : "به‌روزرسانی علاقه‌مندی‌ها انجام نشد.",
    };
  }
}
