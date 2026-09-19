"use client";

import type { Brand, BrandCategory } from "@/types/brand";
import { brandMatchesCategory } from "@/lib/brand-utils";
import { useSearchParams } from "next/navigation";
import FilterSidebar from "./FilterSidebar";
import BrandStrip from "./BrandStrip";
import SortBar from "./SortBar";
import ProductResults from "./ProductResults";

interface CategoryCatalogProps {
  brands: Brand[];
  brandCategories: BrandCategory[];
  categorySlug?: string;
  laptopFilters?: boolean;
}

export default function CategoryCatalog({
  brands,
  brandCategories,
  categorySlug,
  laptopFilters = true,
}: CategoryCatalogProps) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const activeCategory = brandCategories.find((c) => c.slug === (categorySlug || searchParams.get("category")));
  const brandOptions = brands.filter((b) => b.active && brandMatchesCategory(b, activeCategory?.id ?? "", brandCategories))
    .map((b) => ({ value: b.name.toLowerCase(), enName: b.name, faName: b.label, image: b.image, monogram: b.name.slice(0, 2) }));

  return (
    <div className="space-y-6">
      {brandOptions.length > 0 && <BrandStrip brands={brandOptions} />}

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <FilterSidebar brands={brandOptions} laptopFilters={laptopFilters} />

        <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <SortBar />
          </div>

          <ProductResults
            categorySlug={categorySlug}
            query={query}
          />
        </section>
      </div>
    </div>
  );
}
