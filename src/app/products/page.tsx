import { getBrands, getBrandCategories } from "@/lib/brands";
import { Suspense } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import ProductGridSkeleton from "@/components/category/ProductGridSkeleton";

export const dynamic = "force-dynamic";
export default async function ProductsPage() {
  const [brands, brandCategories] = await Promise.all([getBrands(), getBrandCategories()]);
  return <div className="min-h-screen bg-background">
    <Navbar />
    <main className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-black">محصولات فروشگاه</h1>
      <Suspense fallback={<ProductGridSkeleton />}><CategoryCatalog brands={brands} brandCategories={brandCategories} /></Suspense>
    </main>
    <Footer />
  </div>;
}
