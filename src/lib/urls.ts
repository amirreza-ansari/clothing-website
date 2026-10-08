import { brandKey } from "@/lib/brand-utils";

/** Build a public product path without changing the stored slug. */
export function productPath(slug: string): string {
  return `/product/${encodeURIComponent(slug)}`;
}

/** Build a stable, lowercase brand route segment. */
export function brandPath(brand: string): string {
  return `/brand/${encodeURIComponent(brandKey(brand))}`;
}
