import { PRODUCT_BRANDS } from "@/types/product";
import { brandLabels } from "@/lib/brand-labels";
import type { Brand, BrandCategory } from "@/types/brand";

export function brandKey(name: string) { return name.trim().normalize("NFKC").toLowerCase(); }
export function brandMatchesCategory(brand: Pick<Brand, "categoryIds">, categoryId: string, categories: BrandCategory[]) {
  if (!brand.categoryIds.length || !categoryId) return true;
  const parents = new Map(categories.map((c) => [c.id, c.parentId]));
  const seen = new Set<string>();
  let current: string | null = categoryId;
  while (current && !seen.has(current)) {
    if (brand.categoryIds.includes(current)) return true;
    seen.add(current);
    current = parents.get(current) ?? null;
  }
  return false;
}

/** Merge the old enum, storefront logos and actual product values without changing product references. */
export function legacyBrands(content: { name: string; image: string; href: string }[], products: { brand: string; categoryId: string }[]): Brand[] {
  const result = new Map<string, Brand>();
  const add = (name: string) => {
    const key = brandKey(name);
    if (!result.has(key)) result.set(key, { id: key, name: name.trim(), label: brandLabels[name] ?? name.trim(), image: "", categoryIds: [], active: true, showOnHome: false, order: result.size });
    return result.get(key)!;
  };
  PRODUCT_BRANDS.forEach(add);
  for (const product of products) {
    const brand = add(product.brand);
    if (!brand.categoryIds.includes(product.categoryId)) brand.categoryIds.push(product.categoryId);
  }
  for (const [index, item] of content.entries()) {
    let filter = "";
    try { filter = new URL(item.href, "https://store.invalid").searchParams.get("brands")?.split(",")[0] ?? ""; } catch {}
    const known = [...result.values()].find((b) => brandKey(b.name) === brandKey(filter || item.name) || b.label === item.name);
    const brand = known ?? add(filter || item.name);
    brand.label = item.name;
    brand.image = item.image;
    brand.showOnHome = true;
    brand.order = index;
  }
  return [...result.values()];
}
