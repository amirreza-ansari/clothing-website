import "server-only";
import { colorOption } from "@/lib/product-colors";
import { cache } from "react";
import { getProductSpecItems } from "@/lib/product-specs";
import { getCategoryAncestors } from "@/lib/catalog/categories";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices, serializePricing } from "@/lib/pricing";
import { calculateFinalPrice } from "@/lib/price-rounding";
import { legacyProductSlugs } from "@/lib/product-redirects";
import type { BreadcrumbItem, ProductColor, ProductDetail } from "@/types/product-detail";

async function getBreadcrumbs(productName: string, categoryId: unknown): Promise<BreadcrumbItem[]> {
  const category = categoryId ? await CategoryModel.findById(categoryId).select("name slug parentId").lean() : null;
  const ancestors = category ? await getCategoryAncestors(category.parentId, new Set([String(category._id)])) : [];
  return [
    { label: "خانه", href: "/" },
    ...ancestors.map((item) => ({ label: item.name, href: `/category/${encodeURIComponent(item.slug)}` })),
    ...(category ? [{ label: category.name, href: `/category/${encodeURIComponent(category.slug)}` }] : []),
    { label: productName },
  ];
}

function toProductColors(colors: unknown): ProductColor[] {
  if (!Array.isArray(colors) || colors.length === 0) return [];

  return [...new Set(colors.filter((color): color is string => typeof color === "string").map((color) => color.trim().toLowerCase()))]
    .filter(Boolean).map((color) => { const option = colorOption(color); return { name: option.label, value: option.swatch }; });
}

function mapProduct(
  product: Record<string, unknown>,
  breadcrumbs: BreadcrumbItem[],
): ProductDetail {
  const price = Number(product.price ?? 0);
  const discountPercent = Number(product.discountPercent ?? 0);
  const pricing = serializePricing(product.pricing as Parameters<typeof serializePricing>[0]);
  const finalPrice = calculateFinalPrice(price, discountPercent, pricing.roundingZeros);
  const specs = getProductSpecItems(product.specs);
  const images = Array.isArray(product.images)
    ? product.images.map((image) => String(image))
    : [];
  const productName = String(product.name ?? "");
  const brand = String(product.brand ?? "");

  return {
    _id: String(product._id ?? ""),
    slug: String(product.slug ?? ""),
    description: String(product.description ?? ""),
    seoTitle: String(product.seoTitle ?? ""),
    seoDescription: String(product.seoDescription ?? ""),
    name: productName,
    englishName: productName,
    brand,
    price,
    finalPrice,
    discountPercent,
    stock: Math.max(0, Number(product.stock ?? 0) - Number(product.reservedStock ?? 0)),
    images,
    colors: toProductColors(product.colors),
    warranty: String(product.warranty ?? ""),
    seller: "لپ ایران",
    rating: Number(product.rating ?? 0),
    highlights: specs.slice(0, 4),
    specs,
    breadcrumbs,
  };
}

export const getProductDetail = cache(async (slug: string): Promise<ProductDetail | null> => {
  await connectDB();
  await ensureFreshDynamicProductPrices();
  let product = await ProductModel.findOne({ slug }).lean() ?? await ProductModel.findOne({ slugs: slug }).lean();
  const legacy = legacyProductSlugs.get(slug);
  if (!product && legacy) product = await ProductModel.findOne({ slug: legacy }).lean() ?? await ProductModel.findOne({ slugs: legacy }).lean();
  if (!product) return null;
  const breadcrumbs = await getBreadcrumbs(product.name, product.categoryId);
  return mapProduct(product as unknown as Record<string, unknown>, breadcrumbs);
});
