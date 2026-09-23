export interface ProductColor {
  name: string;
  value: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface SpecItem {
  label: string;
  value: string;
}

export interface ProductDetail {
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  _id: string;
  slug: string;
  name: string;
  englishName: string;
  brand: string;
  price: number;
  finalPrice: number;
  discountPercent: number;
  stock: number;
  images: string[];
  colors: ProductColor[];
  warranty: string;
  seller: string;
  rating: number;
  highlights: SpecItem[];
  specs: SpecItem[];
  breadcrumbs: BreadcrumbItem[];
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  timeAgo: string;
  comment: string;
  isVerified: boolean;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
}
