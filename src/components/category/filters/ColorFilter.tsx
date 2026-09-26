"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ColorOption } from "./filter-options";

interface ColorFilterProps {
  options: readonly ColorOption[];
  selected: string[];
  onToggle: (value: string) => void;
}

export default function ColorFilter({
  options,
  selected,
  onToggle,
}: ColorFilterProps) {
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((option) => {
        const isSelected = selected.some((value) => value.toLowerCase() === option.value.toLowerCase());

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onToggle(option.value)}
            aria-pressed={isSelected}
            aria-label={option.label}
            title={`${option.label}${option.count !== undefined ? ` (${option.count.toLocaleString("fa-IR")} کالا)` : ""}`}
            className={cn(
              "flex size-9 items-center justify-center rounded-full border-2 transition-all",
              isSelected
                ? "border-primary ring-2 ring-primary/20 ring-offset-2 ring-offset-card"
                : "border-border hover:scale-105 hover:border-primary/50",
            )}
            style={{ backgroundColor: option.swatch }}
          >
            {isSelected ? (
              <Check
                className={cn(
                  "size-4 drop-shadow-sm",
                  option.isLight ? "text-slate-950" : "text-white",
                )}
                strokeWidth={3}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
