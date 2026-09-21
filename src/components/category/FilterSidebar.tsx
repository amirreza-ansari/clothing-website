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
import {
  type BrandOption,
  COLOR_OPTIONS,
  GPU_OPTIONS,
  PROCESSOR_OPTIONS,
  RAM_OPTIONS,
  SCREEN_OPTIONS,
  type FilterOption,
} from "./filters/filter-options";
import { useFilterParams } from "./filters/use-filter-params";

interface CheckboxOptionGroupProps {
  options: readonly FilterOption[];
  selected: string[];
  onToggle: (value: string, checked: boolean) => void;
}

function CheckboxOptionGroup({
  options,
  selected,
  onToggle,
}: CheckboxOptionGroupProps) {
  return (
    <div className="space-y-3">
      {options.map((option) => (
        <CheckboxFilter
          key={option.value}
          value={option.value}
          checked={selected.includes(option.value)}
          onCheckedChange={(checked) => onToggle(option.value, checked)}
        >
          {option.label}
        </CheckboxFilter>
      ))}
    </div>
  );
}

export default function FilterSidebar({ laptopFilters = true, brands }: { laptopFilters?: boolean; brands: BrandOption[] }) {
  const {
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
  } = useFilterParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  const selectedBrands = getList("brands");
  const selectedProcessors = getList("cpu");
  const selectedRam = getList("ram");
  const selectedGpu = getList("gpu");
  const selectedScreens = getList("screenSize");
  const selectedColors = getList("colors");
  const inStockChecked = searchParams.get("inStock") === "true";

  const filterContent = (
    <div className="divide-y divide-border">
      <FilterSection title="محدوده قیمت">
        <PriceRangeFilter
          key={`${minPrice}-${maxPrice}`}
          min={minPrice}
          max={maxPrice}
          onChange={setPrice}
        />
      </FilterSection>

      <FilterSection title="برند">
        <BrandFilter
          options={brands}
          selected={selectedBrands}
          onToggle={(value, checked) => toggleListValue("brands", value, checked)}
        />
      </FilterSection>

      {laptopFilters && (
        <>
          <FilterSection title="سری پردازنده">
            <CheckboxOptionGroup
              options={PROCESSOR_OPTIONS}
              selected={selectedProcessors}
              onToggle={(value, checked) => toggleListValue("cpu", value, checked)}
            />
          </FilterSection>

          <FilterSection title="حافظه رم">
            <CheckboxOptionGroup
              options={RAM_OPTIONS}
              selected={selectedRam}
              onToggle={(value, checked) => toggleListValue("ram", value, checked)}
            />
          </FilterSection>

          <FilterSection title="کارت گرافیک">
            <CheckboxOptionGroup
              options={GPU_OPTIONS}
              selected={selectedGpu}
              onToggle={(value, checked) => toggleListValue("gpu", value, checked)}
            />
          </FilterSection>

          <FilterSection title="اندازه صفحه نمایش">
            <CheckboxOptionGroup
              options={SCREEN_OPTIONS}
              selected={selectedScreens}
              onToggle={(value, checked) =>
                toggleListValue("screenSize", value, checked)
              }
            />
          </FilterSection>

        </>
      )}

      <FilterSection title="موجودی کالا">
        <InStockFilter checked={inStockChecked} onCheckedChange={setInStock} />
      </FilterSection>

      <FilterSection title="رنگ">
        <ColorFilter
          options={COLOR_OPTIONS}
          selected={selectedColors}
          onToggle={(value) =>
            toggleListValue("colors", value, !selectedColors.includes(value))
          }
        />
      </FilterSection>
    </div>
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
