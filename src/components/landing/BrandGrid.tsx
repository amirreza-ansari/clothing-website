import SectionHeading from "./SectionHeading";
import BrandBrowser from "@/components/landing/BrandBrowser";
import type { Brand, BrandCategory } from "@/types/brand";
export default function BrandGrid({ brands, categories, title = "برندهای محبوب" }: { brands: Brand[]; categories: BrandCategory[]; title?: string }) {
  if (!brands.length) return null;
  return <section dir="rtl" className="my-6 sm:my-10"><SectionHeading title={title} label="فهرست سازندگان" href="/brands" action="همه برندها" /><BrandBrowser compact brands={brands} categories={categories} /></section>;
}
