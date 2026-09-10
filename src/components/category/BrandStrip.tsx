"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

interface BrandStripItem {
  value: string;
  label: string;
  monogram: string;
}

const BRAND_STRIP_ITEMS: BrandStripItem[] = [
  { value: "asus", label: "ASUS", monogram: "ASUS" },
  { value: "lenovo", label: "Lenovo", monogram: "LNV" },
  { value: "apple", label: "MacBook", monogram: "MAC" },
  { value: "hp", label: "HP", monogram: "HP" },
  { value: "dell", label: "Dell", monogram: "DELL" },
  { value: "acer", label: "Acer", monogram: "ACER" },
  { value: "msi", label: "MSI", monogram: "MSI" },
];

function parseBrands(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export default function BrandStrip() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedBrands = parseBrands(searchParams.get("brands"));

  const selectBrand = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const isSelected = selectedBrands.includes(value);

      if (isSelected) {
        params.delete("brands");
      } else {
        params.set("brands", value);
      }

      params.delete("page");
      const query = params.toString();
      router.replace(`${pathname}${query ? `?${query}` : ""}`, {
        scroll: false,
      });
    },
    [pathname, router, searchParams, selectedBrands],
  );

  return (
    <section aria-labelledby="category-brands-title" className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2
          id="category-brands-title"
          className="text-base font-extrabold text-foreground"
        >
          برندها
        </h2>
        <span className="text-xs text-muted-foreground">انتخاب سریع برند</span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {BRAND_STRIP_ITEMS.map((brand) => {
          const active = selectedBrands.includes(brand.value);

          return (
            <button
              key={brand.value}
              type="button"
              onClick={() => selectBrand(brand.value)}
              aria-pressed={active}
              className={cn(
                "group flex min-w-28 shrink-0 items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                active
                  ? "border-primary bg-primary/10 text-primary shadow-card"
                  : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground hover:shadow-card",
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[10px] font-extrabold tracking-wide transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary",
                )}
              >
                {brand.monogram}
              </span>
              <span dir="ltr">{brand.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
