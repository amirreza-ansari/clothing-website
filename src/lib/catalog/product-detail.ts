import "server-only";
import { getCategoryAncestors } from "@/lib/catalog/categories";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import type { BreadcrumbItem, ProductColor, ProductDetail, SpecItem } from "@/types/product-detail";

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

function toSpecItems(specs: unknown): SpecItem[] {
  if (!specs || typeof specs !== "object") return [];

  const productSpecs = specs as Record<string, unknown>;
  const specsTable: SpecItem[] = [
    {
      label: "پردازنده (CPU)",
      value: typeof productSpecs.cpu === "string" ? productSpecs.cpu : "—",
    },
    {
      label: "کارت گرافیک",
      value: typeof productSpecs.gpu === "string" ? productSpecs.gpu : "—",
    },
    {
      label: "صفحه نمایش",
      value:
        typeof productSpecs.screenSize === "number"
          ? `${productSpecs.screenSize}"`
          : "—",
    },
    {
      label: "حافظه رم",
      value: typeof productSpecs.ram === "number" ? `${productSpecs.ram}GB` : "—",
    },
    {
      label: "حافظه داخلی",
      value:
        typeof productSpecs.storage === "string" ? productSpecs.storage : "—",
    },
  ];

  return specsTable;
}

function toProductColors(colors: unknown): ProductColor[] {
  if (!Array.isArray(colors) || colors.length === 0) return [];

  return colors.map((value) => ({
    name: String(value),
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
  const finalPrice = Math.round(price * (1 - discountPercent / 100));
  const specs = toSpecItems(product.specs);
  const images = Array.isArray(product.images)
    ? product.images.map((image) => String(image))
    : [];
  const productName = String(product.name ?? "");
  const brand = String(product.brand ?? "");

  return {
    _id: String(product._id ?? ""),
    slug: String(product.slug ?? ""),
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
    seller: "لامرد لپ‌تاپ",
    rating: Number(product.rating ?? 0),
    highlights: specs.slice(0, 4),
    specs,
    breadcrumbs,
  };
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  await connectDB();
  await ensureFreshDynamicProductPrices();
  const product = await ProductModel.findOne({ slug }).lean();
  if (!product) return null;
  const breadcrumbs = await getBreadcrumbs(product.name, product.categoryId);
  return mapProduct(product as unknown as Record<string, unknown>, breadcrumbs);
}

