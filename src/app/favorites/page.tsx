import { redirect } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import FavoritesClient from "@/components/favorites/FavoritesClient";
import { connectDB } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { getFavoriteProductIds } from "@/lib/favorites";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { serializeProduct } from "@/lib/catalog/serialize";

export const dynamic = "force-dynamic";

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
  const favoriteIds = new Set(favoriteProductIds);
  const products = favoriteProductIds.flatMap((productId) => {
    const product = productsById.get(productId);

    return product
      ? [serializeProduct(product as unknown as Record<string, unknown>, favoriteIds)]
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
