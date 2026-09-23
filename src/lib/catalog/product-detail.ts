import "server-only";
import { cache } from "react";
import { getProductSpecItems } from "@/lib/product-specs";
import { getCategoryAncestors } from "@/lib/catalog/categories";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices, serializePricing } from "@/lib/pricing";
import { calculateFinalPrice } from "@/lib/price-rounding";
import type { BreadcrumbItem, ProductColor, ProductDetail } from "@/types/product-detail";

async function getBreadcrumbs(productName: string, categoryId: unknown): Promise<BreadcrumbItem[]> {
  const category = categoryId ? await CategoryModel.findById(categoryId).select("name slug parentId").lean() : null;
  const ancestors = category ? await getCategoryAncestors(category.parentId, new Set([String(category._id)])) : [];
  return [
    { label: "خانه", href: "/" },
    ...ancestors.map((item) => ({ label: item.name, href: `/category/${item.slug}` })),
    ...(category ? [{ label: category.name, href: `/category/${category.slug}` }] : []),
    { label: productName },
  ];
}

function toProductColors(colors: unknown): ProductColor[] {
  if (!Array.isArray(colors) || colors.length === 0) return [];

  const labels: Record<string, string> = {
    black: "مشکی", silver: "نقره‌ای", white: "سفید", gray: "خاکستری",
    "#000000": "مشکی", "#111827": "مشکی", "#ffffff": "سفید",
    "#9e9e9e": "خاکستری", "#6b7280": "خاکستری", "#64748b": "خاکستری",
    "#c0c0c0": "نقره‌ای", "#cbd5e1": "نقره‌ای", "#d1d5db": "نقره‌ای",
  };
  return colors.map((value, index) => ({
    name: labels[String(value).toLowerCase()] || (String(value).startsWith("#") ? `رنگ ${(index + 1).toLocaleString("fa-IR")}` : String(value)),
    value:
      typeof value === "string" && value.startsWith("#")
        ? value
        : ({ black: "#111827", silver: "#cbd5e1", white: "#ffffff", gray: "#64748b" }[String(value).toLowerCase()] ?? "#94a3b8"),
  }));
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
  const product = await ProductModel.findOne({ slug }).lean();
  if (!product) return null;
  const breadcrumbs = await getBreadcrumbs(product.name, product.categoryId);
  return mapProduct(product as unknown as Record<string, unknown>, breadcrumbs);
});
