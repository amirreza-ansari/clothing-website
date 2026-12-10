import type { Product } from "@/types/product";
import { colorOption } from "@/lib/product-colors";

export type Laptop = Pick<Product, "slug" | "name" | "brand" | "colors" | "finalPrice" | "specs" | "warranty"> & { image: string };
export const usages = [
  { id: "student", title: "دانشجویی", ram: 8, graphics: false },
  { id: "code", title: "برنامه‌نویسی", ram: 16, graphics: false },
  { id: "design", title: "طراحی گرافیک", ram: 16, graphics: true },
  { id: "video", title: "تدوین و تولید محتوا", ram: 16, graphics: true },
  { id: "engineering", title: "مهندسی", ram: 16, graphics: false },
  { id: "gaming", title: "گیمینگ", ram: 16, graphics: true },
  { id: "everyday", title: "استفاده روزمره", ram: 8, graphics: false },
  { id: "office", title: "اداری", ram: 8, graphics: false },
] as const;
const preferences = { brand: "برند", ram: "رم (گیگابایت)", cpu: "پردازنده", gpu: "پردازنده گرافیکی", storage: "حافظه داخلی", screenSize: "اندازه نمایشگر (اینچ)", colors: "رنگ", warranty: "گارانتی" };
type Usage = typeof usages[number];
export function facetLabel(key: string) {
  return preferences[key as keyof typeof preferences] ?? key.slice("attribute:".length);
}

export type FinderSuggestion =
  | { kind: "remove"; key: string; count: number }
  | { kind: "budget"; max: number; extra: number; count: number };
export type FinderFilters = {
  usage?: Usage["id"];
  min?: number;
  max?: number;
  choices?: Record<string, string>;
};

function supportsUsage(item: Laptop, usage: Usage) {
  return item.specs.ram >= usage.ram && (!usage.graphics
    || /rtx|gtx|radeon\s*(rx|pro)|quadro|arc\s*a\d/i.test(item.specs.gpu)
    || (usage.id !== "gaming" && /apple\s*m\d/i.test(item.specs.cpu)));
}

export function indexLaptops(items: Laptop[]) {
  return items.filter(item => Number.isFinite(item.finalPrice) && item.finalPrice > 0)
    .sort((left, right) => left.finalPrice - right.finalPrice || left.slug.localeCompare(right.slug))
    .map(item => {
      const values = new Map<string, Set<string>>();
      function add(key: string, raw: string | number | undefined) {
        const value = typeof raw === "number" ? (Number.isFinite(raw) && raw > 0 ? String(raw) : "") : raw?.trim();
        if (!value) return;
        if (!values.has(key)) values.set(key, new Set());
        values.get(key)!.add(value);
      }
      for (const key of Object.keys(preferences) as (keyof typeof preferences)[]) {
        if (key === "colors") {
          for (const color of item.colors) add(key, colorOption(color).label);
        } else {
          add(key, key === "brand" || key === "warranty" ? item[key] : item.specs[key]);
        }
      }
      for (const { label, value } of item.specs.attributes ?? []) {
        if (label.trim()) add(`attribute:${label.trim()}`, value);
      }
      return { item, values, uses: usages.filter(usage => supportsUsage(item, usage)).map(usage => usage.id) };
    });
}

const collator = new Intl.Collator("fa", { numeric: true });

export function findLaptops(index: ReturnType<typeof indexLaptops>, filters: FinderFilters) {
  const matches: Laptop[] = [];
  const counts = new Map<string, Map<string, number>>();
  const availableUses = new Set<Usage["id"]>();
  const minimums = new Set<number>();
  const maximums = new Set<number>();
  const selections = Object.entries(filters.choices ?? {}).filter(([, value]) => value);
  const unlocked = new Map<string, number>();
  let nextBudget: Extract<FinderSuggestion, { kind: "budget" }> | undefined;

  for (const { item, values, uses } of index) {
    const price = item.finalPrice;
    const aboveMin = price >= (filters.min ?? 0);
    const belowMax = price <= (filters.max ?? Infinity);
    const missed = selections.filter(([key, value]) => !values.get(key)?.has(value));
    if (!missed.length && aboveMin && belowMax) {
      for (const use of uses) availableUses.add(use);
    }
    if (filters.usage && !uses.includes(filters.usage)) continue;
    if (aboveMin && belowMax && missed.length === 1) {
      const key = missed[0][0];
      unlocked.set(key, (unlocked.get(key) ?? 0) + 1);
    }
    if (aboveMin && !belowMax && !missed.length && filters.max !== undefined) {
      if (!nextBudget || price < nextBudget.max) nextBudget = { kind: "budget", max: price, extra: price - filters.max, count: 1 };
      else if (price === nextBudget.max) nextBudget.count++;
    }
    if (!missed.length) {
      if (belowMax) minimums.add(price);
      if (aboveMin) maximums.add(price);
      if (aboveMin && belowMax) matches.push(item);
    }
    if (!aboveMin || !belowMax || missed.length > 1) continue;
    for (const [key, options] of values) {
      if (missed.length && missed[0][0] !== key) continue;
      if (!counts.has(key)) counts.set(key, new Map());
      const bucket = counts.get(key)!;
      for (const value of options) bucket.set(value, (bucket.get(value) ?? 0) + 1);
    }
  }
  if (matches.length && filters.min !== undefined) minimums.add(filters.min);
  if (matches.length && filters.max !== undefined) maximums.add(filters.max);
  const selectedKeys = selections.map(([key]) => key);
  const attributes = [...new Set([...counts.keys(), ...selectedKeys])].filter(key => key.startsWith("attribute:")).sort(collator.compare);
  const keys = [...Object.keys(preferences), ...attributes];
  const facets = keys.filter(key => counts.has(key) || selectedKeys.includes(key)).map(key => ({
    key, label: facetLabel(key),
    options: [...(counts.get(key) ?? new Map<string, number>())].sort(([left], [right]) => collator.compare(left, right)),
  }));
  const bestRemoval = [...unlocked].sort(([left, a], [right, b]) => b - a || collator.compare(left, right))[0];
  const suggestion: FinderSuggestion | undefined = matches.length ? undefined : bestRemoval
    ? { kind: "remove", key: bestRemoval[0], count: bestRemoval[1] } : nextBudget;
  return { matches, facets, availableUses, suggestion, minimums: [...minimums].sort((a,b) => a-b), maximums: [...maximums].sort((a,b) => a-b) };
}
