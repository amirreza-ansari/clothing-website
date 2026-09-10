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
] as const;

export type ProductBrand = (typeof PRODUCT_BRANDS)[number];

export const PRODUCT_BADGES = [
  "پیشنهاد ویژه",
  "فروش ویژه",
  "پرفروش",
  "جدید",
  "ارسال رایگان",
  "گارانتی اصالت",
] as const;

export type ProductBadge = (typeof PRODUCT_BADGES)[number];

/** Hardware specifications shown in the PDP specs table and sidebar filters. */
export interface ProductSpecs {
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
  createdAt: string;
  updatedAt: string;
}
