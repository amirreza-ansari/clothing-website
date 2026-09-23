"use client";

import type { ProductsResponse } from "@/lib/catalog/contracts";
import type { Brand, BrandCategory } from "@/types/brand";
import { brandMatchesCategory } from "@/lib/brand-utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import FilterSidebar from "./FilterSidebar";
import BrandStrip from "./BrandStrip";
import SortBar from "./SortBar";
import ProductResults from "./ProductResults";

interface CategoryCatalogProps {
  results: ProductsResponse;
  brands: Brand[];
  brandCategories: BrandCategory[];
  categorySlug?: string;
  laptopFilters?: boolean;
}

export default function CategoryCatalog({
  results,
  brands,
  brandCategories,
  categorySlug,
  laptopFilters = true,
}: CategoryCatalogProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const query = searchParams.toString();
  const activeCategory = brandCategories.find((c) => c.slug === (categorySlug || searchParams.get("category")));
  const brandOptions = brands.filter((b) => b.active && brandMatchesCategory(b, activeCategory?.id ?? "", brandCategories))
    .map((b) => ({ value: b.name.toLowerCase(), enName: b.name, faName: b.label, image: b.image, monogram: b.name.slice(0, 2) }));

  return (
    <div className="space-y-6">
      {searchParams.get("q") && <div className="flex flex-wrap items-center gap-3 text-sm"><span className="text-muted-foreground">عبارت جستجو:</span><button type="button" aria-label="حذف عبارت جستجو" className="flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary" onClick={() => {
        const next = new URLSearchParams(query); next.delete("q"); next.delete("page");
        router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
      }}><span className="truncate">{searchParams.get("q")}</span><X className="size-3.5 shrink-0" /></button></div>}
      {brandOptions.length > 0 && <BrandStrip brands={brandOptions} />}

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <FilterSidebar brands={brandOptions} laptopFilters={laptopFilters} />

        <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <SortBar />
          </div>

          <ProductResults
            data={results}
            query={query}
          />
        </section>
      </div>
    </div>
  );
}
