import { redirect } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import FavoritesClient from "@/components/favorites/FavoritesClient";
import { connectDB } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { getFavoriteProductIds } from "@/lib/favorites";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices, serializePricing } from "@/lib/pricing";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

function serializeFavoriteProduct(
  product: Record<string, unknown>,
): Product {
  const price = Number(product.price ?? 0);
  const discountPercent = Number(product.discountPercent ?? 0);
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
    finalPrice: Math.round(price * (1 - discountPercent / 100)),
    stock: Number(product.stock ?? 0),
    images: Array.isArray(product.images)
      ? product.images.map((image) => String(image))
      : [],
    colors: Array.isArray(product.colors)
      ? product.colors.map((color) => String(color))
      : [],
    categoryId: String(product.categoryId ?? ""),
    specs: {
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
    isFavorite: true,
    pricing: serializePricing(
      product.pricing as Parameters<typeof serializePricing>[0],
    ),
    createdAt: serializeDate(product.createdAt),
    updatedAt: serializeDate(product.updatedAt),
  };
}

export default async function FavoritesPage() {
  const userId = await getSessionUserId();

  if (!userId) {
    redirect("/login");
  }

  await connectDB();
  await ensureFreshDynamicProductPrices();

  const favoriteProductIds = await getFavoriteProductIds(userId);
  const favoriteProducts = favoriteProductIds.length
    ? await ProductModel.find({ _id: { $in: favoriteProductIds } }).lean()
    : [];
  const productsById = new Map(
    favoriteProducts.map((product) => [String(product._id), product]),
  );
  const products = favoriteProductIds.flatMap((productId) => {
    const product = productsById.get(productId);

    return product
      ? [serializeFavoriteProduct(product as unknown as Record<string, unknown>)]
      : [];
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <FavoritesClient products={products} />
      </main>

      <Footer />
    </div>
  );
}
