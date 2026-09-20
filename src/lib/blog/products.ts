import "server-only";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { serializeProduct } from "@/lib/catalog/serialize";
import { MAX_BLOG_PRODUCTS, normalizeSearch } from "./content";
import type { BlogProduct } from "@/types/blog";

const projection = "name slug images price discountPercent pricing stock reservedStock";
function card(row: Record<string, unknown>): BlogProduct {
  const product = serializeProduct(row);
  return {
    id: product._id,
    name: product.name,
    slug: product.slug,
    image: product.images[0] ?? "",
    price: product.price,
    finalPrice: product.finalPrice,
    stock: product.stock,
  };
}

export async function findBlogProducts(ids: string[]): Promise<BlogProduct[]> {
  const valid = [...new Set(ids)]
    .filter((id) => /^[a-f\d]{24}$/i.test(id))
    .slice(0, MAX_BLOG_PRODUCTS);
  if (!valid.length || !process.env.MONGODB_URI) return [];
  await connectDB();
  await ensureFreshDynamicProductPrices();
  return (
    await ProductModel.find({ _id: { $in: valid } })
      .select(projection)
      .lean()
  ).map(card);
}

export async function searchBlogProducts(
  query: string,
): Promise<BlogProduct[]> {
  const terms = normalizeSearch(query).split(" ").filter(Boolean).slice(0, 8);
  if (!terms.length) return [];
  await connectDB();
  // Escape user input before accommodating Persian/Arabic keyboard variants.
  const conditions = terms.map((term) => {
    const pattern = term
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/ی/g, "[یي]")
      .replace(/ک/g, "[کك]");
    const regex = new RegExp(pattern, "i");
    return { $or: [{ name: regex }, { slug: regex }, { brand: regex }] };
  });
  // Search uses stored catalog prices; opening the article refreshes FX prices
  // through the same pricing service used by the product catalog.
  return (
    await ProductModel.find({ $and: conditions })
      .select(projection)
      .sort({ updatedAt: -1, _id: 1 })
      .limit(8)
      .maxTimeMS(3000)
      .lean()
  ).map(card);
}
