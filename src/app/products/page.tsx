import { catalogPageData } from "@/lib/catalog/page-data";
import { listingPolicy, pageMetadata, searchValues, paginatedTitle, collectionSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { getBrands } from "@/lib/brands";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import CategoryCatalog from "@/components/category/CategoryCatalog";
import CatalogHeading from "@/components/category/CatalogHeading";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: PageProps<"/products">) {
  const params = searchValues(await searchParams);
  const results = await catalogPageData(params.toString());
  const policy = listingPolicy("/products", params);
  return pageMetadata({ title: paginatedTitle("خرید لپ‌تاپ، سخت‌افزار و لوازم جانبی | لپ ایران", results.currentPage), description: "محصولات لپ ایران را بر اساس مشخصات، برند و قیمت مقایسه کنید و موجودی و گارانتی هر محصول را ببینید.", ...policy, noindex: policy.noindex || results.totalCount === 0 });
}
export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;
  const [brands, results] = await Promise.all([getBrands(), catalogPageData(searchValues(params).toString())]);
  return <div className="min-h-screen bg-background">
    <JsonLd data={collectionSchema(listingPolicy("/products", searchValues(params)).path, "محصولات فروشگاه", results.products)} />
    <Navbar />
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
      <CatalogHeading title={q?.trim() ? `نتایج جستجو برای «${q.trim().slice(0, 120)}»` : "محصولات فروشگاه"} />
      <CategoryCatalog results={results} brands={brands} />
    </main>
    <Footer />
  </div>;
}
