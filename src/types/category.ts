export interface CategoryTree {
  _id: string;
  name: string;
  slug: string;
  icon: string | null;
  order: number;
  image: string;
  showOnHome: boolean;
  children?: CategoryTree[];
}

/** Category as consumed by UI code (serialized, plain JSON). */
export interface Category {
  _id: string;
  /** Farsi display name, e.g. «لپ‌تاپ گیمینگ». */
  name: string;
  slug: string;
  /** Parent category id; null for the mega menu's top level (3-level hierarchy). */
  parentId: string | null;
  /** Icon identifier (e.g. a Lucide icon name). */
  icon: string | null;
  /** Sort position among siblings in the mega menu. */
  order: number;
  image?: string;
  showOnHome?: boolean;
  createdAt: string;
  updatedAt: string;
}
