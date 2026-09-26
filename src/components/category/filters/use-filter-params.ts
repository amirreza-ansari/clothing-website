"use client";

import { useCallback, useMemo, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PROPERTY_PREFIX } from "@/lib/catalog/filter-config";

export const FILTER_PARAM_KEYS = [
  "minPrice",
  "maxPrice",
  "brands",
  "cpu",
  "ram",
  "gpu",
  "screenSize",
  "inStock",
  "colors",
] as const;

function parseList(params: URLSearchParams, key: string): string[] {
  if (key.startsWith(PROPERTY_PREFIX)) return params.getAll(key);
  const value = params.get(key);
  if (!value) return [];

  return value
    .split(",")
    .map((item) => ["colors", "brands"].includes(key) ? item.trim().toLowerCase() : item.trim())
    .filter(Boolean);
}

function parsePrice(value: string | null, fallback: number): number {
  if (value === null) return fallback;

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  return Math.max(0, Math.floor(parsed));
}

export function useFilterParams(bounds = { min: 0, max: 0 }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const replaceUrl = useCallback(
    (params: URLSearchParams) => {
      params.delete("page");
      const query = params.toString();
      const url = `${pathname}${query ? `?${query}` : ""}`;
      startTransition(() => router.replace(url, { scroll: false }));
    },
    [pathname, router],
  );

  const getList = useCallback(
    (key: string) => parseList(searchParams, key),
    [searchParams],
  );

  const setPrice = useCallback(
    (value: readonly [number, number]) => {
      const params = new URLSearchParams(searchParams.toString());
      const [nextMin, nextMax] = value;

      if (nextMin > bounds.min) {
        params.set("minPrice", String(nextMin));
      } else {
        params.delete("minPrice");
      }

      if (nextMax < bounds.max) {
        params.set("maxPrice", String(nextMax));
      } else {
        params.delete("maxPrice");
      }

      replaceUrl(params);
    },
    [replaceUrl, searchParams, bounds.min, bounds.max],
  );

  const setInStock = useCallback(
    (checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString());

      if (checked) {
        params.set("inStock", "true");
      } else {
        params.delete("inStock");
      }

      replaceUrl(params);
    },
    [replaceUrl, searchParams],
  );

  const toggleListValue = useCallback(
    (key: string, value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString());
      const currentValues = parseList(params, key);
      const nextValues = checked
        ? currentValues.includes(value)
          ? currentValues
          : [...currentValues, value]
        : currentValues.filter((item) => item !== value);

      if (key.startsWith(PROPERTY_PREFIX)) {
        params.delete(key);
        nextValues.forEach((item) => params.append(key, item));
      } else if (nextValues.length > 0) {
        params.set(key, nextValues.join(","));
      } else {
        params.delete(key);
      }

      replaceUrl(params);
    },
    [replaceUrl, searchParams],
  );

  const clearAll = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    FILTER_PARAM_KEYS.forEach((key) => params.delete(key));
    [...params.keys()].filter((key) => key.startsWith(PROPERTY_PREFIX)).forEach((key) => params.delete(key));
    replaceUrl(params);
  }, [replaceUrl, searchParams]);

  const activeCount = useMemo(() => [...new Set(searchParams.keys())].filter((key) =>
    ((FILTER_PARAM_KEYS as readonly string[]).includes(key) || key.startsWith(PROPERTY_PREFIX)) && searchParams.get(key),
  ).length, [searchParams]);
  const minPrice = parsePrice(searchParams.get("minPrice"), bounds.min);
  const maxPrice = parsePrice(searchParams.get("maxPrice"), bounds.max);

  return {
    pending,
    searchParams,
    getList,
    minPrice,
    maxPrice,
    activeCount,
    hasActiveFilters: activeCount > 0,
    setPrice,
    setInStock,
    toggleListValue,
    clearAll,
  };
}
