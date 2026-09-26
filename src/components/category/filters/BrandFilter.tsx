/* eslint-disable @next/next/no-img-element -- Administrator-managed brand logos. */
"use client";

import CheckboxFilter from "./CheckboxFilter";
import type { BrandOption } from "./filter-options";

interface BrandFilterProps {
  options: readonly BrandOption[];
  selected: string[];
  onToggle: (value: string, checked: boolean) => void;
}

export default function BrandFilter({
  options,
  selected,
  onToggle,
}: BrandFilterProps) {
  return (
    <div className="space-y-3">
      {options.map((option) => (
        <CheckboxFilter
          key={option.value}
          value={option.value}
          checked={selected.includes(option.value)}
          onCheckedChange={(checked) => onToggle(option.value, checked)}
        >
          <span className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-[10px] font-extrabold tracking-wide text-muted-foreground">
              {option.image ? <img src={option.image} alt="" className="size-full rounded bg-white object-contain p-1" /> : option.monogram}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-foreground">
                {option.enName}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {option.faName}
              </span>
            </span>
            {option.count !== undefined && <span className="ms-auto text-xs text-muted-foreground">{option.count.toLocaleString("fa-IR")}</span>}
          </span>
        </CheckboxFilter>
      ))}
    </div>
  );
}
