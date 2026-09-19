"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProductColor } from "@/types/product-detail";

interface ColorSelectorProps {
  colors: ProductColor[];
}

export default function ColorSelector({ colors }: ColorSelectorProps) {
  const [selectedColor, setSelectedColor] = useState(colors[0]?.value ?? "");

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between text-sm">
        <span className="font-bold text-foreground">انتخاب رنگ</span>
        <span className="text-xs text-muted-foreground" dir="auto">
          {colors.find((color) => color.value === selectedColor)?.name}
        </span>
      </div>

      <div role="radiogroup" aria-label="انتخاب رنگ" className="flex flex-wrap gap-2">
        {colors.map((color) => {
          const isSelected = selectedColor === color.value;

          return (
            <button
              key={color.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedColor(color.value)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold text-foreground transition-colors",
                isSelected
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border bg-card hover:border-primary/50",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border border-border",
                  isSelected && "border-primary",
                )}
                style={{ backgroundColor: color.value }}
              >
                {isSelected ? <Check className="size-3 text-white drop-shadow" /> : null}
              </span>
              <span dir="auto">{color.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
