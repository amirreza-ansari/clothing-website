export const MAX_PRODUCT_ATTRIBUTES = 100;

export const PRODUCT_BRANDS = [
  "ASUS",
  "Lenovo",
  "HP",
  "Dell",
  "Acer",
  "MSI",
  "Apple",
  "Microsoft",
  "Samsung",
  "Huawei",
  "Gigabyte",
  "Razer",
  "Logitech",
  "Sony",
  "JBL",
  "HyperX",
  "LG",
] as const;

/** Brand names are managed in the database; PRODUCT_BRANDS supplies legacy migration only. */
export type ProductBrand = string;

export const PRODUCT_BADGES = [
  "پیشنهاد ویژه",
  "فروش ویژه",
  "پرفروش",
  "جدید",
  "ارسال رایگان",
  "گارانتی اصالت",
] as const;

export type ProductBadge = (typeof PRODUCT_BADGES)[number];

export const PRODUCT_PRICING_MODES = ["fixed", "dynamic"] as const;
export type ProductPricingMode = (typeof PRODUCT_PRICING_MODES)[number];

export const PRODUCT_PRICING_CURRENCIES = ["USD", "AED"] as const;
export type ProductPricingCurrency = (typeof PRODUCT_PRICING_CURRENCIES)[number];

/** Pricing source and FX metadata stored alongside a product. */
export interface ProductPricing {
  /** `fixed` keeps the entered Toman price; `dynamic` recalculates `price` from FX. */
  mode: ProductPricingMode;
  /** Source currency for dynamic pricing. */
  currency: ProductPricingCurrency | null;
  /** Admin-entered product price in the selected foreign currency. */
  foreignPrice: number;
  /** Percentage markup applied on top of the FX conversion. */
  markupPercent: number;
  /** Round base and discounted prices to the nearest 10^n Tomans; 0 disables rounding. */
  roundingZeros: number;
  /** Last FX rate used to calculate the Toman price. */
  fxRate: number | null;
  /** Last time the dynamic Toman price was recalculated. */
  fxUpdatedAt: string | null;
}

/** Hardware specifications shown in the PDP specs table and sidebar filters. */
export interface ProductSpecs {
  /** Category-specific specifications for peripherals and monitors. */
  attributes?: { label: string; value: string }[];
  cpu: string;
  gpu: string;
  /** RAM size in gigabytes. */
  ram: number;
  /** Storage description, e.g. «۱ ترابایت SSD NVMe». */
  storage: string;
  /** Screen size in inches. */
  screenSize: number;
}

/** Product as consumed by UI code (serialized, plain JSON). */
export interface Product {
  _id: string;
  /** Farsi display name, e.g. «لپ‌تاپ ایسوس ROG Strix G16». */
  name: string;
  slug: string;
  brand: ProductBrand;
  /** Base price in Tomans. */
  price: number;
  /** Discount percentage, 0–100. */
  discountPercent: number;
  /** Computed from price and discountPercent (Mongoose virtual). */
  finalPrice: number;
  stock: number;
  /** Image URLs; the first entry is the primary image. */
  images: string[];
  /** Color slugs or hex values, e.g. ["#1F2937", "silver"]. */
  colors: string[];
  categoryId: string;
  specs: ProductSpecs;
  /** Warranty description, e.g. «۱۸ ماه گارانتی سازگار ارقام». */
  warranty: string;
  badges: ProductBadge[];
  /** Average rating, 0–5. */
  rating: number;
  /** Whether the current authenticated user has saved this product. */
  isFavorite?: boolean;
  /** Pricing mode and, for dynamic products, FX source metadata. */
  pricing: ProductPricing;
  createdAt: string;
  updatedAt: string;
}
