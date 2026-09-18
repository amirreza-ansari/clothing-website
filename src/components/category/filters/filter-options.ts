export const PRICE_MIN = 0;
export const PRICE_MAX = 100_000_000;
export const PRICE_STEP = 1_000_000;

export interface FilterOption {
  value: string;
  label: string;
}

export interface BrandOption {
  value: string;
  enName: string;
  faName: string;
  monogram: string;
}

export interface ColorOption {
  value: string;
  label: string;
  swatch: string;
  isLight?: boolean;
}

export const BRAND_OPTIONS: readonly BrandOption[] = [
  { value: "asus", enName: "ASUS", faName: "ایسوس", monogram: "AS" },
  { value: "lenovo", enName: "Lenovo", faName: "لنوو", monogram: "LE" },
  { value: "apple", enName: "Apple", faName: "اپل (مک‌بوک)", monogram: "AP" },
  { value: "hp", enName: "HP", faName: "اچ‌پی", monogram: "HP" },
  { value: "dell", enName: "Dell", faName: "دل", monogram: "DE" },
  { value: "acer", enName: "Acer", faName: "ایسر", monogram: "AC" },
  { value: "msi", enName: "MSI", faName: "ام‌اس‌آی", monogram: "MS" },
  { value: "samsung", enName: "Samsung", faName: "سامسونگ", monogram: "SA" },
  { value: "razer", enName: "Razer", faName: "ریزر", monogram: "RZ" },
  { value: "logitech", enName: "Logitech", faName: "لاجیتک", monogram: "LO" },
  { value: "sony", enName: "Sony", faName: "سونی", monogram: "SO" },
  { value: "jbl", enName: "JBL", faName: "جی‌بی‌ال", monogram: "JB" },
  { value: "hyperx", enName: "HyperX", faName: "هایپرایکس", monogram: "HX" },
  { value: "lg", enName: "LG", faName: "ال‌جی", monogram: "LG" },
];

export const PROCESSOR_OPTIONS: readonly FilterOption[] = [
  { value: "ultra", label: "Intel Core Ultra" },
  { value: "ryzen", label: "AMD Ryzen" },
  { value: "m-series", label: "Apple M-series" },
  { value: "core-i", label: "Intel Core i" },
];

export const RAM_OPTIONS: readonly FilterOption[] = [
  { value: "8", label: "8GB" },
  { value: "16", label: "16GB" },
  { value: "32", label: "32GB" },
  { value: "64", label: "64GB" },
];

export const GPU_OPTIONS: readonly FilterOption[] = [
  { value: "rtx-40", label: "سری RTX 40" },
  { value: "rtx-30", label: "سری RTX 30" },
  { value: "rtx-20", label: "سری RTX 20" },
  { value: "integrated", label: "بدون گرافیک مجزا" },
];

export const SCREEN_OPTIONS: readonly FilterOption[] = [
  { value: "up-to-13", label: "تا ۱۳ اینچ" },
  { value: "13-15.6", label: "۱۳.۱ تا ۱۵.۶ اینچ" },
  { value: "above-16.9", label: "بیش از ۱۶.۹ اینچ" },
];

export const COLOR_OPTIONS: readonly ColorOption[] = [
  { value: "#111827", label: "مشکی", swatch: "#111827" },
  { value: "#6B7280", label: "خاکستری", swatch: "#6B7280" },
  { value: "#D1D5DB", label: "نقره‌ای", swatch: "#D1D5DB", isLight: true },
  { value: "#0066FF", label: "آبی", swatch: "#0066FF" },
  { value: "#22D3EE", label: "فیروزه‌ای", swatch: "#22D3EE", isLight: true },
  { value: "#EF4444", label: "قرمز", swatch: "#EF4444" },
  { value: "#8B5CF6", label: "بنفش", swatch: "#8B5CF6" },
  { value: "#22C55E", label: "سبز", swatch: "#22C55E" },
  { value: "#F59E0B", label: "طلایی", swatch: "#F59E0B", isLight: true },
];
