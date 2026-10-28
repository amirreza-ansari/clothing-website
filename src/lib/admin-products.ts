import "server-only";

import { adminQuery } from "@/lib/admin-query";
import { resolveCategoryIds } from "@/lib/catalog/list-products";
import { productSearchConditions } from "@/lib/catalog/search";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";

export async function listAdminProducts(params: Record<string, string | string[] | undefined>) {
  await connectDB();
  const { q, status, page: requestedPage } = adminQuery(params);
  const categorySlug = typeof params.category === "string" ? params.category : "";
  const categoryIds = await resolveCategoryIds(categorySlug || null);
  const search = productSearchConditions(q);
  const available = { $subtract: [{ $ifNull: ["$stock", 0] }, { $ifNull: ["$reservedStock", 0] }] };
  const filter = {
    ...(categoryIds ? { categoryId: { $in: categoryIds } } : {}),
    ...(search.length ? { $and: search } : {}),
    ...(status === "low"
      ? { $expr: { $lte: [available, 3] } }
      : status === "available"
        ? { $expr: { $gt: [available, 0] } }
        : status === "discount" ? { discountPercent: { $gt: 0 } } : {}),
  };
  const [total, unfilteredTotal] = await Promise.all([
    ProductModel.countDocuments(filter),
    Object.keys(filter).length ? ProductModel.countDocuments({}) : Promise.resolve(null),
  ]);
  // Deleting the last row on a page must not strand the admin on an empty page.
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / 20)));
  const skip = (page - 1) * 20;
  const products = await ProductModel.find(filter)
    // FX refreshes give many rows the same updatedAt. Creation order stays stable
    // across those refreshes; _id breaks ties for imports created together.
    .sort({ createdAt: -1, _id: -1 }).skip(skip).limit(20).lean();
  return { products, total, unfilteredTotal, q, status, categorySlug, page, skip };
}
