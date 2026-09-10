"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PRICE_MAX, PRICE_MIN } from "./filter-options";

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
  const value = params.get(key);
  if (!value) return [];

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePrice(value: string | null, fallback: number): number {
  if (value === null) return fallback;

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  return Math.min(PRICE_MAX, Math.max(PRICE_MIN, Math.floor(parsed)));
}

export function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const replaceUrl = useCallback(
    (params: URLSearchParams) => {
      params.delete("page");
      const query = params.toString();
      const url = `${pathname}${query ? `?${query}` : ""}`;
      router.replace(url, { scroll: false });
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

      if (nextMin > PRICE_MIN) {
        params.set("minPrice", String(nextMin));
      } else {
        params.delete("minPrice");
      }

      if (nextMax < PRICE_MAX) {
        params.set("maxPrice", String(nextMax));
      } else {
        params.delete("maxPrice");
      }

      replaceUrl(params);
    },
    [replaceUrl, searchParams],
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

      if (nextValues.length > 0) {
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
    replaceUrl(params);
  }, [replaceUrl, searchParams]);

  const activeCount = useMemo(() => {
    return FILTER_PARAM_KEYS.reduce((count, key) => {
      const value = searchParams.get(key);
      return value ? count + 1 : count;
    }, 0);
  }, [searchParams]);

  const minPrice = useMemo(
    () => parsePrice(searchParams.get("minPrice"), PRICE_MIN),
    [searchParams],
  );
  const maxPrice = useMemo(
    () => parsePrice(searchParams.get("maxPrice"), PRICE_MAX),
    [searchParams],
  );

  return {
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
