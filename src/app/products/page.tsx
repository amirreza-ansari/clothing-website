import { getBrands, getBrandCategories } from "@/lib/brands";
import { Suspense } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import ProductGridSkeleton from "@/components/category/ProductGridSkeleton";
import CatalogHeading from "@/components/category/CatalogHeading";

export const dynamic = "force-dynamic";
export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;
  const [brands, brandCategories] = await Promise.all([getBrands(), getBrandCategories()]);
  return <div className="min-h-screen bg-background">
    <Navbar />
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
      <CatalogHeading title={q?.trim() ? `نتایج جستجو برای «${q.trim().slice(0, 120)}»` : "محصولات فروشگاه"} />
      <Suspense fallback={<ProductGridSkeleton />}><CategoryCatalog brands={brands} brandCategories={brandCategories} /></Suspense>
    </main>
    <Footer />
  </div>;
}
