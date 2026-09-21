import Link from "next/link";
import BrandBrowser from "@/components/landing/BrandBrowser";
import type { Brand, BrandCategory } from "@/types/brand";
export default function BrandGrid({ brands, categories, title = "برندهای محبوب" }: { brands: Brand[]; categories: BrandCategory[]; title?: string }) {
  return <section dir="rtl" className="my-6 sm:my-10"><div className="mb-3 flex sm:mb-4 items-center justify-between gap-4"><h2 className="text-base font-extrabold sm:text-2xl">{title}</h2><Link href="/brands" className="inline-flex min-h-11 shrink-0 items-center text-xs font-medium text-primary sm:text-sm">مشاهده همه برندها</Link></div><BrandBrowser compact brands={brands} categories={categories} /></section>;
}
