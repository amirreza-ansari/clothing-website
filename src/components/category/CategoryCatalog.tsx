"use client";

import type { ProductsResponse } from "@/lib/catalog/contracts";
import type { Brand } from "@/types/brand";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PROPERTY_PREFIX, propertyLabel } from "@/lib/catalog/filter-config";
import { colorOption } from "@/lib/product-colors";
import { FILTER_PARAM_KEYS } from "./filters/use-filter-params";
import { X } from "lucide-react";
import FilterSidebar from "./FilterSidebar";
import BrandStrip from "./BrandStrip";
import SortBar from "./SortBar";
import ProductResults from "./ProductResults";

interface CategoryCatalogProps {
  results: ProductsResponse;
  brands: Brand[];
  fixedBrand?: boolean;
  defaultSort?: string;
}

export default function CategoryCatalog({
  results,
  brands,
  fixedBrand = false,
  defaultSort = "popular",
}: CategoryCatalogProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const query = searchParams.toString();
  const brandOptions = (fixedBrand ? [] : results.filterMeta?.availableBrands ?? []).map((option) => {
    const brand = brands.find((item) => item.name.toLowerCase() === option.slug);
    return { value: option.slug, enName: option.name, faName: brand?.label ?? option.name,
      image: brand?.image, monogram: option.name.slice(0, 2), count: option.count };
  });

  return (
    <div className="space-y-6">
      {searchParams.get("q") && <div className="flex flex-wrap items-center gap-3 text-sm"><span className="text-muted-foreground">عبارت جستجو:</span><button type="button" aria-label="حذف عبارت جستجو" className="flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary" onClick={() => {
        const next = new URLSearchParams(query); next.delete("q"); next.delete("page");
        router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
      }}><span className="truncate">{searchParams.get("q")}</span><X className="size-3.5 shrink-0" /></button></div>}
      <div className="flex flex-wrap gap-2" aria-label="فیلترهای انتخاب‌شده">
        {[...new Set(searchParams.keys())].filter((key) => key.startsWith(PROPERTY_PREFIX) || (FILTER_PARAM_KEYS as readonly string[]).includes(key)).flatMap((key) => {
          const values = key.startsWith(PROPERTY_PREFIX) ? searchParams.getAll(key) : ["brands", "colors", "cpu", "gpu", "ram", "screenSize"].includes(key) ? (searchParams.get(key) ?? "").split(",") : searchParams.getAll(key);
          return values.filter(Boolean).map((value) => {
            const facet = results.filterMeta?.properties.find((item) => `${PROPERTY_PREFIX}${item.key}` === key);
            const label = facet?.label ?? (key.startsWith(PROPERTY_PREFIX) ? propertyLabel(key.slice(PROPERTY_PREFIX.length)) : ({ brands: "برند", colors: "رنگ", minPrice: "حداقل قیمت", maxPrice: "حداکثر قیمت", inStock: "موجودی", cpu: "پردازنده", gpu: "گرافیک", ram: "رم", screenSize: "نمایشگر" }[key] ?? key));
            const display = key === "colors" ? colorOption(value).label : key === "inStock" ? (value === "true" ? "موجود" : "ناموجود") : key.endsWith("Price") ? `${Number(value).toLocaleString("fa-IR")} تومان` : facet?.options.find((option) => option.value === value)?.label ?? value;
            return <button key={`${key}-${value}`} type="button" aria-label={`حذف ${label}: ${display}`} className="flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs" onClick={() => {
              const next = new URLSearchParams(query); next.delete(key); next.delete("page");
              const remaining = values.filter((item) => item !== value);
              if (key.startsWith(PROPERTY_PREFIX)) remaining.forEach((item) => next.append(key, item));
              else if (remaining.length) next.set(key, remaining.join(","));
              router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
            }}><span className="truncate">{label}: {display}</span><X className="size-3.5 shrink-0" /></button>;
          });
        })}
      </div>
      {brandOptions.length > 0 && <BrandStrip brands={brandOptions} />}

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <FilterSidebar brands={brandOptions} meta={results.filterMeta} />

        <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <SortBar defaultSort={defaultSort} />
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
