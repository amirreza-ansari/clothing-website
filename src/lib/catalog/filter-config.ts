/** Shared catalog filter contract. Property values use repeated URL parameters so commas stay literal. */
export const PROPERTY_PREFIX = "filter.";
export const SPEC_FIELDS = {
  cpu: "پردازنده",
  gpu: "کارت گرافیک",
  ram: "حافظه رم",
  storage: "حافظه داخلی",
  screenSize: "اندازه صفحه نمایش",
} as const;

export interface FilterRule {
  key: string;
  label: string;
  enabled: boolean;
  values: string[];
}
export interface CategoryFilterSettings {
  autoDiscover: boolean;
  rules: FilterRule[];
}
export interface FacetOption { value: string; label: string; count: number }
export interface PropertyFacet { key: string; label: string; options: FacetOption[] }
export interface CatalogFilterMeta {
  minAvailablePrice: number;
  maxAvailablePrice: number;
  availableBrands: { name: string; slug: string; count: number }[];
  colors: { value: string; label: string; swatch: string; isLight: boolean; count: number }[];
  properties: PropertyFacet[];
}
export const DEFAULT_FILTER_SETTINGS: CategoryFilterSettings = { autoDiscover: true, rules: [] };

export function isPropertyKey(key: string) {
  return (key.startsWith("attribute:") && key.slice(10).trim().length > 0 && key.length <= 90)
    || (key.startsWith("spec:") && Object.hasOwn(SPEC_FIELDS, key.slice(5)));
}

export function propertyLabel(key: string) {
  return key.startsWith("attribute:") ? key.slice(10) : SPEC_FIELDS[key.slice(5) as keyof typeof SPEC_FIELDS] ?? key;
}

export function parseFilterSettings(input: unknown): CategoryFilterSettings {
  if (!input || typeof input !== "object") throw new Error("تنظیمات فیلتر معتبر نیست.");
  const value = input as Partial<CategoryFilterSettings>;
  if (typeof value.autoDiscover !== "boolean" || !Array.isArray(value.rules) || value.rules.length > 100)
    throw new Error("حداکثر ۱۰۰ فیلتر تعریف کنید.");
  const seen = new Set<string>();
  const rules = value.rules.map((rule) => {
    if (!rule || typeof rule.key !== "string" || !isPropertyKey(rule.key) || seen.has(rule.key)
      || typeof rule.label !== "string" || !rule.label.trim() || rule.label.length > 80
      || typeof rule.enabled !== "boolean" || !Array.isArray(rule.values) || rule.values.length > 100
      || rule.values.some((item) => typeof item !== "string" || !item.trim() || item.length > 300))
      throw new Error("نام و مقادیر فیلتر را بررسی کنید؛ ویژگی تکراری مجاز نیست.");
    seen.add(rule.key);
    return { key: rule.key, label: rule.label.trim(), enabled: rule.enabled, values: [...new Set(rule.values.map((item) => item.trim()))] };
  });
  return { autoDiscover: value.autoDiscover, rules };
}

export function configureProperties(discovered: PropertyFacet[], settings = DEFAULT_FILTER_SETTINGS): PropertyFacet[] {
  const byKey = new Map(discovered.map((facet) => [facet.key, facet]));
  const configured = settings.rules.filter((rule) => rule.enabled).map((rule) => {
    const facet = byKey.get(rule.key);
    const options = new Map((facet?.options ?? []).map((option) => [option.value, option]));
    // Manually ordered values stay first; future product values are always included.
    const ordered = rule.values.map((value) => options.get(value) ?? { value, label: value, count: 0 });
    const manual = new Set(rule.values);
    return { key: rule.key, label: rule.label, options: [...ordered, ...(facet?.options ?? []).filter((option) => !manual.has(option.value))] };
  });
  const managed = new Set(settings.rules.map((rule) => rule.key));
  return [...configured, ...(settings.autoDiscover ? discovered.filter((facet) => !managed.has(facet.key)) : [])];
}

export function parsePropertySelections(params: URLSearchParams) {
  const selections: { key: string; values: string[] }[] = [];
  for (const name of new Set(params.keys())) {
    if (!name.startsWith(PROPERTY_PREFIX) || !isPropertyKey(name.slice(PROPERTY_PREFIX.length))) continue;
    const values = [...new Set(params.getAll(name).filter((value) => value.trim() && value.length <= 300))].slice(0, 100);
    if (values.length) selections.push({ key: name.slice(PROPERTY_PREFIX.length), values });
    if (selections.length === 100) break;
  }
  return selections;
}
