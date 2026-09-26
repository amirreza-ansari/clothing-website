import "server-only";

import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { availableStockExpression } from "@/lib/payment-lifecycle";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { ProductModel } from "@/models/Product";
import { FINAL_PRICE_EXPRESSION } from "./list-products";
import { serializeProduct } from "./serialize";

export async function getSimilarProducts(
  productId: string,
  favoriteProductIds: ReadonlySet<string> = new Set(),
) {
  if (!Types.ObjectId.isValid(productId)) return [];
  await connectDB();
  await ensureFreshDynamicProductPrices();

  const current = await ProductModel.findById(productId).lean();
  if (!current?.categoryId) return [];
  const { finalPrice } = serializeProduct(current as unknown as Record<string, unknown>);

  const products = await ProductModel.aggregate<Record<string, unknown>>([
    { $match: {
      _id: { $ne: current._id },
      categoryId: current.categoryId,
      $expr: { $gt: [availableStockExpression, 0] },
    } },
    { $addFields: {
      priceDistance: { $abs: { $subtract: [FINAL_PRICE_EXPRESSION, finalPrice] } },
      sameBrand: { $eq: [{ $toLower: "$brand" }, current.brand.toLowerCase()] },
    } },
    { $sort: { priceDistance: 1, sameBrand: -1, rating: -1, _id: 1 } },
    { $limit: 8 },
  ]);

  return products.map((product) => serializeProduct(product, favoriteProductIds));
}
