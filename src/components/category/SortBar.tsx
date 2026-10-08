"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BadgePercent,
  Clock3,
  Flame,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SortOption {
  value: string;
  label: string;
  icon: LucideIcon;
}

const SORT_OPTIONS: SortOption[] = [
  { value: "popular", label: "محبوب‌ترین", icon: Flame },
  { value: "newest", label: "جدیدترین", icon: Clock3 },
  { value: "cheapest", label: "ارزان‌ترین", icon: ArrowDown },
  { value: "expensive", label: "گران‌ترین", icon: ArrowUp },
  { value: "discount", label: "بیشترین تخفیف", icon: BadgePercent },
];

export default function SortBar({ defaultSort = "popular" }: { defaultSort?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get("sort") ?? defaultSort;

  const selectSort = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());

      if (value === defaultSort) {
        params.delete("sort");
      } else {
        params.set("sort", value);
      }

      params.delete("page");
      const query = params.toString();
      router.replace(`${pathname}${query ? `?${query}` : ""}`, {
        scroll: false,
      });
    },
    [pathname, router, searchParams, defaultSort],
  );

  return (
    <div
      aria-label="مرتب‌سازی محصولات"
      className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {SORT_OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = currentSort === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => selectSort(option.value)}
            aria-pressed={active}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-card"
                : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
