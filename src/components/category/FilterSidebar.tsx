"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import BrandFilter from "./filters/BrandFilter";
import CheckboxFilter from "./filters/CheckboxFilter";
import ColorFilter from "./filters/ColorFilter";
import FilterSection from "./filters/FilterSection";
import InStockFilter from "./filters/InStockFilter";
import MobileFilterDrawer from "./filters/MobileFilterDrawer";
import PriceRangeFilter from "./filters/PriceRangeFilter";
import type { BrandOption } from "./filters/filter-options";
import { PROPERTY_PREFIX, type CatalogFilterMeta } from "@/lib/catalog/filter-config";
import { useFilterParams } from "./filters/use-filter-params";

export default function FilterSidebar({ meta, brands }: { meta?: CatalogFilterMeta; brands: BrandOption[] }) {
  const {
    pending,
    searchParams,
    getList,
    minPrice,
    maxPrice,
    activeCount,
    hasActiveFilters,
    setPrice,
    setInStock,
    toggleListValue,
    clearAll,
  } = useFilterParams({ min: meta?.minAvailablePrice ?? 0, max: meta?.maxAvailablePrice ?? 0 });
  const [mobileOpen, setMobileOpen] = useState(false);

  const selectedBrands = getList("brands");
  const selectedColors = getList("colors").map((value) => value.toLowerCase());
  const inStockChecked = searchParams.get("inStock") === "true";

  const filterContent = (
    <fieldset disabled={pending} aria-busy={pending} className="min-w-0 divide-y divide-border disabled:opacity-60">
      {meta && meta.maxAvailablePrice > 0 && <FilterSection title="محدوده قیمت">
        <PriceRangeFilter
          key={`${minPrice}-${maxPrice}-${meta.minAvailablePrice}-${meta.maxAvailablePrice}`}
          lowerBound={meta.minAvailablePrice}
          upperBound={meta.maxAvailablePrice}
          min={minPrice}
          max={maxPrice}
          onChange={setPrice}
        />
      </FilterSection>}

      {brands.length > 0 && <FilterSection title="برند">
        <BrandFilter
          options={brands}
          selected={selectedBrands}
          onToggle={(value, checked) => toggleListValue("brands", value, checked)}
        />
      </FilterSection>}

      {meta?.properties.map((facet, index) => {
        const key = `${PROPERTY_PREFIX}${facet.key}`;
        const selected = getList(key);
        const options = [...facet.options, ...selected.filter((value) => !facet.options.some((option) => option.value === value))
          .map((value) => ({ value, label: value, count: 0 }))];
        return <FilterSection key={facet.key} title={facet.label} count={selected.length} defaultOpen={index < 5 || selected.length > 0}>
          <div className="max-h-64 space-y-3 overflow-y-auto overscroll-contain pe-1">
            {options.map((option) => <CheckboxFilter key={option.value} value={option.value}
              checked={selected.includes(option.value)}
              onCheckedChange={(checked) => toggleListValue(key, option.value, checked)}>
              <span className="flex min-w-0 items-start justify-between gap-2">
                <span className="break-words" dir="auto">{option.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{option.count.toLocaleString("fa-IR")}</span>
              </span>
            </CheckboxFilter>)}
          </div>
        </FilterSection>;
      })}

      <FilterSection title="موجودی کالا">
        <InStockFilter checked={inStockChecked} onCheckedChange={setInStock} />
      </FilterSection>

      {!!meta?.colors.length && <FilterSection title="رنگ">
        <ColorFilter
          options={meta.colors}
          selected={selectedColors}
          onToggle={(value) =>
            toggleListValue("colors", value, !selectedColors.includes(value))
          }
        />
      </FilterSection>}
    </fieldset>
  );

  return (
    <>
      <aside className="hidden lg:sticky lg:top-44 lg:block">
        <div className="max-h-[calc(100dvh-12rem)] overflow-y-auto overscroll-y-contain rounded-2xl [scrollbar-width:thin] border border-border bg-card p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-foreground">
              <SlidersHorizontal className="size-5 text-primary" />
              فیلترها
            </h2>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAll}
                disabled={pending}
                className="rounded-lg px-2 py-1 text-xs font-bold text-destructive transition-colors hover:bg-destructive/10"
              >
                پاک کردن فیلترها
              </button>
            ) : null}
          </div>
          {filterContent}
        </div>
      </aside>

      <MobileFilterDrawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        activeCount={activeCount}
        showClear={hasActiveFilters}
        onClear={clearAll}
      >
        {filterContent}
      </MobileFilterDrawer>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 lg:hidden"
      >
        <SlidersHorizontal className="size-5" />
        فیلترها
        {activeCount > 0 ? (
          <span className="flex size-6 items-center justify-center rounded-full bg-accent-action text-xs font-bold text-accent-foreground">
            {activeCount}
          </span>
        ) : null}
      </button>
    </>
  );
}
