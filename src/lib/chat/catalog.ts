import "server-only";
import { Types } from "mongoose";
import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
import { connectDB } from "@/lib/db";
import { availableStockExpression } from "@/lib/payment-lifecycle";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { serializeProduct } from "@/lib/catalog/serialize";
import { FINAL_PRICE_EXPRESSION, resolveCategoryIds } from "@/lib/catalog/list-products";
import { keywordPattern, normalizePersian } from "./contracts";
import type { ShoppingFilters, ChatProduct } from "@/types/chat";
import type { Product } from "@/types/product";
import { formatNumber } from "@/lib/format";

export async function chatCategories() {
  await connectDB();
  return CategoryModel.find().select("name slug parentId").sort({ order: 1 }).limit(150).maxTimeMS(3000).lean();
}

export function buildChatMatch(filters: ShoppingFilters, categoryIds: Types.ObjectId[] | null) {
  const conditions: Record<string, unknown>[] = [{ $expr: { $gt: [availableStockExpression, 0] } }];
  if (categoryIds) conditions.push({ categoryId: { $in: categoryIds } });
  if (filters.brands.length) conditions.push({ brand: { $in: filters.brands } });
  const range = (key: string, min: number | null, max: number | null) => {
    if (min !== null || max !== null) conditions.push({ [key]: { ...(min !== null ? { $gte: min } : {}), ...(max !== null ? { $lte: max } : {}) } });
  };
  range("finalPrice", filters.minPrice, filters.maxPrice);
  range("specs.ram", filters.minRam, filters.maxRam);
  range("specs.screenSize", filters.minScreen, filters.maxScreen);
  for (const key of ["cpu", "gpu", "storage"] as const) {
    if (filters[key]) conditions.push({ [`specs.${key}`]: { $regex: keywordPattern(filters[key]), $options: "i" } });
  }
  for (const keyword of filters.keywords) {
    conditions.push({ $or: ["name", "brand", "specs.cpu", "specs.gpu", "specs.storage"].map(key => ({
      [key]: { $regex: keywordPattern(keyword), $options: "i" },
    })) });
  }
  return { $and: conditions };
}

export async function searchChatProducts(filters: ShoppingFilters, ids?: string[], intent = ""): Promise<Product[]> {
  await connectDB();
  await ensureFreshDynamicProductPrices();
  const categoryIds = await resolveCategoryIds(filters.category);
  // Soft ranking changes order only, never the customer's explicit constraints.
  const purpose = normalizePersian(intent);
  const graphics = /گیم|بازی|رندر|تدوین|gaming|render|video/.test(purpose);
  const memory = graphics || /برنامهنویسی|برنامه نویسی|مهندسی|طراحی|فتوشاپ|گرافیک|photoshop|design|programming|engineering/.test(purpose);
  const fitScore = { $add: [
    graphics ? { $cond: [{ $regexMatch: { input: "$specs.gpu", regex: "rtx|gtx|radeon rx", options: "i" } }, 3, 0] } : 0,
    memory ? { $cond: [{ $gte: ["$specs.ram", 16] }, 1, 0] } : 0,
  ] };
  const products = await ProductModel.aggregate([
    ...(ids ? [{ $match: { _id: { $in: ids.map(id => new Types.ObjectId(id)) } } }] : []),
    { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
    { $match: buildChatMatch(filters, categoryIds) },
    { $addFields: { chatFit: fitScore } },
    { $sort: { chatFit: -1, rating: -1, finalPrice: 1, _id: 1 } },
    { $limit: 8 },
  ]).option({ maxTimeMS: 3000 });
  return products.map(p => serializeProduct(p));
}

/** An explicit public projection: purchase costs and FX margins never reach GapGPT. */
export function productContext(product: Product) {
  const short = (s: string) => s.slice(0, 180);
  return { id: product._id, name: short(product.name), brand: product.brand, priceToman: product.finalPrice,
    available: product.stock > 0, warranty: short(product.warranty),
    specs: { cpu: short(product.specs.cpu), gpu: short(product.specs.gpu), ram: product.specs.ram,
      storage: short(product.specs.storage), screenSize: product.specs.screenSize } };
}

export async function currentProductContext(slug?: string) {
  if (!slug) return null;
  await ensureFreshDynamicProductPrices();
  const product = await ProductModel.findOne({ slug }).maxTimeMS(3000).lean();
  return product ? productContext(serializeProduct(product as unknown as Record<string, unknown>)) : null;
}

export async function recentProductContext(ids: string[] = []) {
  if (!ids.length) return [];
  await ensureFreshDynamicProductPrices();
  const products = await ProductModel.find({ _id: { $in: ids.slice(0, 3) } }).maxTimeMS(3000).lean();
  return ids.flatMap(id => {
    const product = products.find(p => String(p._id) === id);
    return product ? [productContext(serializeProduct(product as unknown as Record<string, unknown>))] : [];
  });
}

export function toChatProduct(product: Product, reason: string): ChatProduct {
  return { id: product._id, slug: product.slug, name: product.name, image: product.images[0] || "", price: product.finalPrice,
    specs: [product.specs.cpu, `${formatNumber(product.specs.ram)} گیگابایت رم`, product.specs.gpu, product.specs.storage], reason };
}
