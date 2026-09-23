import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import ContentPage from "@/components/content/ContentPage";
import BrandBrowser from "@/components/landing/BrandBrowser";
import { getBrands, getBrandCategories } from "@/lib/brands";
export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata({ path: "/brands", title: "برندها | لپ ایران", description: "برندهای لپ‌تاپ، ماوس، کیبورد و سایر محصولات فروشگاه را بر اساس دسته‌بندی پیدا کنید." });
export default async function BrandsPage() {
  const [brands, categories] = await Promise.all([getBrands(), getBrandCategories()]);
  return <ContentPage title="برندهای فروشگاه" description="نوع محصول و برند موردنظر را انتخاب کنید و محصولات آن را ببینید."><BrandBrowser brands={brands.filter((b) => b.active)} categories={categories} /></ContentPage>;
}
