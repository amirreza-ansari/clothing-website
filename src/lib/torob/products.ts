import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { load } from "cheerio";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { calculateFinalPrice } from "@/lib/price-rounding";
import { getProductSpecItems } from "@/lib/product-specs";
import { encodeTorobCursor, TOROB_PAGE_SIZE, torobProductSlug, type TorobProduct, type TorobRequest, type TorobResult } from "./contract";

type FeedDocument = {
  _id: Types.ObjectId; name: string; slug: string; price: number; discountPercent?: number;
  pricing?: { roundingZeros?: number }; stock?: number; reservedStock?: number;
  images?: string[]; specs?: unknown; warranty?: string; description?: string;
  createdAt?: Date; updatedAt?: Date; torobUpdatedAt?: Date;
  torobCategory?: { name?: string; updatedAt?: Date };
};

function text(value: string | undefined, max: number) {
  return Array.from((value ?? "").trim()).slice(0, max).join("");
}
function absolute(value: string, origin: string, max: number) {
  const url = new URL(value, origin);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.href.length > max) {
    throw new Error("Invalid Torob product URL");
  }
  return url.href;
}

export function serializeTorobProduct(product: FeedDocument, origin: string): TorobProduct {
  const currentPrice = calculateFinalPrice(product.price, product.discountPercent ?? 0, product.pricing?.roundingZeros ?? 0);
  if (!Number.isSafeInteger(currentPrice) || currentPrice < 0 || !Number.isFinite(product.price) || product.price < 0) {
    throw new Error("Invalid Torob product price");
  }
  const title = text(product.name, 500);
  if (!title || !product.slug) throw new Error("Invalid Torob product identity");
  const added = product.createdAt ?? product._id.getTimestamp();
  const updated = new Date(Math.max(added.getTime(), (product.updatedAt ?? added).getTime(),
    (product.torobCategory?.updatedAt ?? added).getTime()));
  const html = load(product.description ?? "");
  html("script, style").remove();
  const description = text(html.root().text().replace(/\s+/g, " "), 500);
  const category = text(product.torobCategory?.name, 200);
  const guarantee = text(product.warranty, 200);
  const oldPrice = Math.round(product.price);
  if (!Number.isSafeInteger(oldPrice)) throw new Error("Invalid Torob base price");
  return {
    page_unique: String(product._id),
    page_url: absolute(`/product/${encodeURIComponent(product.slug)}`, origin, 1500),
    title, current_price: currentPrice,
    ...(oldPrice > currentPrice ? { old_price: oldPrice } : {}),
    availability: (product.stock ?? 0) - (product.reservedStock ?? 0) > 0,
    ...(category ? { category_name: category } : {}),
    image_links: (product.images ?? []).map(image => {
      if (!image.trim()) throw new Error("Empty Torob product image URL");
      return absolute(image, origin, 1000);
    }),
    spec: Object.fromEntries(getProductSpecItems(product.specs).map(item => [item.label, item.value])),
    ...(guarantee ? { guarantee } : {}), ...(description ? { short_desc: description } : {}),
    date_added: added.toISOString(), date_updated: updated.toISOString(),
  };
}

/** Join category information so category renames also participate in update sorting. */
function enrichment(): PipelineStage[] {
  return [
    { $lookup: { from: CategoryModel.collection.name, localField: "categoryId", foreignField: "_id", as: "torobCategory" } },
    { $set: { torobCategory: { $arrayElemAt: ["$torobCategory", 0] }, createdAt: { $ifNull: ["$createdAt", { $toDate: "$_id" }] } } },
    { $set: { torobUpdatedAt: { $max: ["$createdAt", "$updatedAt", "$torobCategory.updatedAt"] } } },
  ];
}

export async function getTorobProducts(input: TorobRequest, origin: string): Promise<TorobResult> {
  await connectDB();
  await ensureFreshDynamicProductPrices();
  const page = input.kind === "page" || input.kind === "cursor" ? input.page : 1;
  const base = { api_version: "torob_api_v3" as const, current_page: page, next_cursor: null };
  let pipeline: PipelineStage[];
  if (input.kind === "cursor") {
    pipeline = [
      ...(input.after ? [{ $match: { _id: { $lt: new Types.ObjectId(input.after) } } }] : []),
      { $sort: { _id: -1 } }, { $limit: TOROB_PAGE_SIZE + 1 }, ...enrichment(),
    ];
    const rows = await ProductModel.aggregate<FeedDocument>(pipeline).option({ maxTimeMS: 10000 });
    const products = rows.slice(0, TOROB_PAGE_SIZE).map(row => serializeTorobProduct(row, origin));
    return { ...base, total: null, max_pages: null, products,
      next_cursor: rows.length > TOROB_PAGE_SIZE ? encodeTorobCursor(products.at(-1)!.page_unique, page + 1) : null };
  }
  if (input.kind === "page") {
    const sort: Record<string, 1 | -1> = input.sort === "date_added_desc" ? { createdAt: -1, _id: -1 } : { torobUpdatedAt: -1, _id: -1 };
    pipeline = [...enrichment(), { $facet: {
      count: [{ $count: "total" }],
      products: [{ $sort: sort }, { $skip: (page - 1) * TOROB_PAGE_SIZE }, { $limit: TOROB_PAGE_SIZE }],
    } }];
    const [result] = await ProductModel.aggregate<{ count: { total: number }[]; products: FeedDocument[] }>(pipeline).option({ maxTimeMS: 10000 });
    const total = result.count[0]?.total ?? 0;
    return { ...base, total, max_pages: Math.max(1, Math.ceil(total / TOROB_PAGE_SIZE)),
      products: result.products.map(row => serializeTorobProduct(row, origin)) };
  }
  const match = input.kind === "ids"
    ? { _id: { $in: input.ids.filter(id => /^[a-f\d]{24}$/i.test(id)).map(id => new Types.ObjectId(id)) } }
    : { slug: { $in: input.urls.map(url => torobProductSlug(url, origin)).filter(slug => slug !== null) } };
  const rows = await ProductModel.aggregate<FeedDocument>([{ $match: match }, { $sort: { _id: -1 } }, ...enrichment()]).option({ maxTimeMS: 10000 });
  return { ...base, total: rows.length, max_pages: 1, products: rows.map(row => serializeTorobProduct(row, origin)) };
}
