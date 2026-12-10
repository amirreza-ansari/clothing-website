import "server-only";
import { soldProductIds } from "./sales";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { availableStockExpression } from "@/lib/payment-lifecycle";
import { getCurrentFavoriteProductIds } from "@/lib/favorites";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { serializeProduct } from "./serialize";

// Request-scoped only: favorites must never be shared across visitors.
export const featuredProducts = cache(async (section: string, requestedLimit: number) => {
  await connectDB();
  await ensureFreshDynamicProductPrices();
  const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 24) : 12;
  const query = { $expr: { $gt: [availableStockExpression, 0] }, ...(section === "deals" ? { discountPercent: { $gt: 0 } } : {}) };
  const sort: Record<string, 1 | -1> = section === "deals"
    ? { discountPercent: -1, _id: 1 }
    : section === "popular" || section === "bestsellers" ? { rating: -1, createdAt: -1, _id: 1 } : { createdAt: -1, _id: 1 };
  if (section === "bestsellers") {
    const ranked = await soldProductIds();
    if (!ranked.length) return [];
    const [rows, favorites] = await Promise.all([
      ProductModel.aggregate([{ $match: { ...query, _id: { $in: ranked } } },
        { $addFields: { salesRank: { $indexOfArray: [ranked, "$_id"] } } },
        { $sort: { salesRank: 1 } }, { $limit: limit }]), getCurrentFavoriteProductIds(),
    ]);
    return rows.map(row => serializeProduct(row, favorites));
  }
  const [products, favorites] = await Promise.all([
    ProductModel.find(query).sort(sort).limit(limit).lean(), getCurrentFavoriteProductIds(),
  ]);
  return products.map(product => serializeProduct(product as unknown as Record<string, unknown>, favorites));
});
