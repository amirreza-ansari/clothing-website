import Link from "next/link";
import BrandBrowser from "@/components/landing/BrandBrowser";
import type { Brand, BrandCategory } from "@/types/brand";
export default function BrandGrid({ brands, categories, title = "برندهای محبوب" }: { brands: Brand[]; categories: BrandCategory[]; title?: string }) {
  return <section dir="rtl" className="my-12"><div className="mb-6 flex items-center justify-between gap-4"><h2 className="text-2xl font-extrabold">{title}</h2><Link href="/brands" className="text-sm font-medium text-primary">مشاهده همه برندها</Link></div><BrandBrowser compact brands={brands} categories={categories} /></section>;
}
