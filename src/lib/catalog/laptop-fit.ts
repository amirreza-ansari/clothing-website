import type { Product } from "@/types/product";

export type Laptop = Pick<Product, "slug" | "name" | "brand" | "finalPrice" | "specs" | "warranty"> & { image: string };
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
export const preferences = { brand: "برند", ram: "رم (گیگابایت)", screenSize: "اندازه نمایشگر (اینچ)", storage: "حافظه داخلی", gpu: "پردازنده گرافیکی" };
export type Preference = keyof typeof preferences;
export function specValue(item: Laptop, key: Preference) {
  return String(key === "brand" ? item.brand : item.specs[key] || "");
}
export function matchingLaptops(items: Laptop[], usage: typeof usages[number], budget: number, choices: Partial<Record<Preference, string>>) {
  return items.filter(item => item.finalPrice > 0 && item.finalPrice <= budget && item.specs.ram >= usage.ram
    && (!usage.graphics || /rtx|gtx|radeon\s*(rx|pro)|quadro|arc\s*a\d/i.test(item.specs.gpu)
      || (usage.id !== "gaming" && /apple\s*m\d/i.test(item.specs.cpu)))
    && (Object.keys(choices) as Preference[]).every(key => !choices[key] || specValue(item, key) === choices[key]))
    .sort((left, right) => left.finalPrice - right.finalPrice || left.slug.localeCompare(right.slug));
}
