"use client";

import { useSearchParams } from "next/navigation";
import FilterSidebar from "./FilterSidebar";
import BrandStrip from "./BrandStrip";
import SortBar from "./SortBar";
import ProductResults from "./ProductResults";

interface CategoryCatalogProps {
  categorySlug?: string;
  laptopFilters?: boolean;
}

export default function CategoryCatalog({
  categorySlug,
  laptopFilters = true,
}: CategoryCatalogProps) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return (
    <div className="space-y-6">
      {laptopFilters && <BrandStrip />}

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <FilterSidebar laptopFilters={laptopFilters} />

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
