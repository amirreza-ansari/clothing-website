import "server-only";
import { serializePricing } from "@/lib/pricing";
import { calculateFinalPrice } from "@/lib/price-rounding";
import type { Product } from "@/types/product";
import { getSpecAttributes } from "@/lib/product-specs";

export function serializeProduct(
  product: Record<string, unknown>,
  favoriteProductIds: ReadonlySet<string> = new Set(),
): Product {
  const price = Number(product.price ?? 0);
  const discountPercent = Number(product.discountPercent ?? 0);
  const pricing = serializePricing(product.pricing as Parameters<typeof serializePricing>[0]);
  const specs = (product.specs ?? {}) as Record<string, unknown>;
  const serializeDate = (value: unknown) =>
    value instanceof Date ? value.toISOString() : String(value ?? "");

  return {
    _id: String(product._id ?? ""),
    name: String(product.name ?? ""),
    slug: String(product.slug ?? ""),
    brand: product.brand as Product["brand"],
    price,
    discountPercent,
    finalPrice: calculateFinalPrice(price, discountPercent, pricing.roundingZeros),
    stock: Math.max(0, Number(product.stock ?? 0) - Number(product.reservedStock ?? 0)),
    images: Array.isArray(product.images)
      ? product.images.map((image) => String(image))
      : [],
    colors: Array.isArray(product.colors)
      ? product.colors.map((color) => String(color))
      : [],
    categoryId: String(product.categoryId ?? ""),
    specs: {
      ...(getSpecAttributes(specs).length ? { attributes: getSpecAttributes(specs) } : {}),
      cpu: String(specs.cpu ?? ""),
      gpu: String(specs.gpu ?? ""),
      ram: Number(specs.ram ?? 0),
      storage: String(specs.storage ?? ""),
      screenSize: Number(specs.screenSize ?? 0),
    },
    warranty: String(product.warranty ?? ""),
    badges: Array.isArray(product.badges)
      ? (product.badges as Product["badges"])
      : [],
    rating: Number(product.rating ?? 0),
    isFavorite: favoriteProductIds.has(String(product._id)),
    pricing,
    createdAt: serializeDate(product.createdAt),
    updatedAt: serializeDate(product.updatedAt),
  };
}
