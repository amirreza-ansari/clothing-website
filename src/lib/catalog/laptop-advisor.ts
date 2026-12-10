import { formatNumber, formatToman } from "@/lib/format";
import { normalizeDigits } from "@/lib/mobile";
import type { FinderFilters, Laptop } from "./laptop-fit";

export const priorities = {
  price: "هزینهٔ کمتر",
  screen: "نمایشگر کوچک‌تر",
  ram: "اجرای هم‌زمان چند برنامه",
  ssd: "فضای بیشتر برای فایل‌ها و پروژه‌ها",
} as const;
export type Priority = keyof typeof priorities;

export function priorityOptions(usage: FinderFilters["usage"]): Priority[] {
  return usage === "student" || usage === "office" || usage === "everyday"
    ? ["price", "screen", "ram"] : ["price", "screen", "ram", "ssd"];
}

export function parseBudget(text: string): number | undefined | null {
  const value = normalizeDigits(text.trim());
  if (!value) return undefined;
  if (!/^(?:\d+|\d{1,3}(?:[,٬]\d{3})+)$/.test(value)) return null;
  const amount = Number(value.replace(/[,٬]/g, ""));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function ssdGigabytes(storage: string): number | undefined {
  const segments = normalizeDigits(storage).replace(/٫/g, ".").split(/\s*(?:[+＋;؛]|\sو\s|\sand\s)\s*/i);
  let total = 0;
  for (const segment of segments) {
    if (!/\b(?:SSD|NVMe)\b/i.test(segment)) continue;
    if (/\bHDD\b/i.test(segment)) return undefined;
    const sizes = [...segment.matchAll(/(\d+(?:\.\d+)?)\s*(TB\b|GB\b|ترابایت|گیگابایت)/gi)];
    if (sizes.length !== 1 || /\d\s*[x×*]\s*\d/i.test(segment)) return undefined;
    const [, amount, unit] = sizes[0];
    total += Number(amount) * (/^(?:tb|ترابایت)$/i.test(unit) ? 1000 : 1);
  }
  return total > 0 && Number.isFinite(total) ? total : undefined;
}

function priorityValue(item: Laptop, priority: Priority) {
  switch (priority) {
    case "ram": return item.specs.ram;
    case "screen": return item.specs.screenSize;
    case "ssd": return ssdGigabytes(item.specs.storage);
    case "price": return item.finalPrice;
  }
}

export function rankLaptops(matches: Laptop[], priority: Priority = "price") {
  const ranked = matches.map(item => {
    const raw = priorityValue(item, priority);
    const value = raw !== undefined && Number.isFinite(raw) && raw > 0 ? raw : undefined;
    return { item, value };
  }).sort((left, right) => {
    if (left.value === undefined && right.value !== undefined) return 1;
    if (right.value === undefined && left.value !== undefined) return -1;
    const delta = (left.value ?? 0) - (right.value ?? 0);
    return (priority === "ram" || priority === "ssd" ? -delta : delta)
      || left.item.finalPrice - right.item.finalPrice || left.item.slug.localeCompare(right.item.slug);
  });
  const cheapest = ranked.reduce((min, row) => Math.min(min, row.item.finalPrice), Infinity);
  return ranked.map(({ item, value }) => {
    const difference = item.finalPrice - cheapest;
    const priceNote = difference
      ? `${formatToman(difference)} گران‌تر از ارزان‌ترین مدل سازگار است.`
      : "کمترین قیمت را بین مدل‌های سازگار دارد.";
    const evidence = priority === "price" ? "" : value === undefined
      ? ({ ram: "مقدار رم مشخص نیست.", screen: "اندازهٔ نمایشگر مشخص نیست.", ssd: "ظرفیت SSD مشخص نیست." })[priority]
      : ({ ram: `${formatNumber(value)} گیگابایت رم برای اجرای هم‌زمان برنامه‌ها دارد.`,
           screen: `اندازهٔ نمایشگر این مدل ${formatNumber(value)} اینچ است.`,
           ssd: `ظرفیت SSD ثبت‌شده برای این مدل ${formatNumber(value)} گیگابایت است.` })[priority];
    return { item, reason: [evidence, priceNote].filter(Boolean).join(" ") };
  });
}
