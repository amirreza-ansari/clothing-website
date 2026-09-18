import "server-only";

import mongoose from "mongoose";
import { getSessionUserId } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { UserModel } from "@/models/User";

export async function getFavoriteProductIds(
  userId: string,
): Promise<string[]> {
  await connectDB();

  const user = await UserModel.findById(userId)
    .select("favoriteProductIds")
    .lean();

  if (!user?.favoriteProductIds) return [];

  return user.favoriteProductIds.map((productId) => String(productId));
}

export async function isProductFavorite(
  userId: string,
  productId: string,
): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(productId)) return false;

  const favoriteIds = await getFavoriteProductIds(userId);
  return favoriteIds.includes(productId);
}

export async function toggleFavoriteProduct(
  userId: string,
  productId: string,
): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new AppError("شناسه محصول نامعتبر است.");
  }

  await connectDB();

  const favoriteObjectId = new mongoose.Types.ObjectId(productId);
  const productExists = await ProductModel.exists({ _id: favoriteObjectId });
  if (!productExists) {
    throw new AppError("محصول موردنظر یافت نشد.");
  }

  const user = await UserModel.findById(userId)
    .select("favoriteProductIds")
    .lean();

  if (!user) {
    throw new AppError("کاربر یافت نشد.");
  }

  const favoriteProductIds = (user.favoriteProductIds ?? []).map((favoriteId) =>
    String(favoriteId),
  );
  const isAlreadyFavorite = favoriteProductIds.includes(productId);

  if (isAlreadyFavorite) {
    await UserModel.updateOne(
      { _id: userId },
      { $pull: { favoriteProductIds: favoriteObjectId } },
    );

    return false;
  }

  await UserModel.updateOne(
    { _id: userId },
    { $addToSet: { favoriteProductIds: favoriteObjectId } },
  );


  return true;
}

export async function getCurrentFavoriteProductIds(): Promise<Set<string>> {
  const userId = await getSessionUserId();
  return new Set(userId ? await getFavoriteProductIds(userId) : []);
}
