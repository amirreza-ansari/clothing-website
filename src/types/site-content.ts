import type { BlogSettings } from "./blog";
export interface BannerContent {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  cta: string;
  href: string;
  image: string;
}
export interface HomeSection {
  id: string;
  title: string;
  visible: boolean;
  limit: number;
}
export interface ArticleContent {
  slug: string;
  title: string;
  summary: string;
  published: boolean;
  sections: { title: string; text: string }[];
}
export interface BranchLocation {
  latitude: number;
  longitude: number;
}
export interface StoreBranch {
  id: string;
  name: string;
  province: string;
  city: string;
  address: string;
  phone: string;
  location?: BranchLocation | null;
}
export interface SiteContent {
  footer?: FooterContent;
  branches: StoreBranch[];
  blog?: BlogSettings;
  blogMigratedAt?: string;
  faqs: { question: string; answer: string }[];
  storeName: string;
  tagline: string;
  description: string;
  announcement: string;
  phone: string;
  email: string;
  address: string;
  enamadVerificationFilename: string;
  enamadUrl: string;
  hero: BannerContent[];
  promos: BannerContent[];
  sections: HomeSection[];
  brands: { name: string; image: string; href: string }[];
  trust: { title: string; description: string }[];
  navigation: { label: string; href: string }[];
  articles: ArticleContent[];
  pages: { slug: string; title: string; text: string; published: boolean }[];
  imageOptimization: ImageOptimizationSettings;
}

export interface FooterContent {
  phones: { number: string; label: string }[];
  links: { label: string; href: string }[];
  linksTitle: string;
  contactTitle: string;
  contactLinkLabel: string;
  contactLinkHref: string;
  logoImage: string;
  logoHref: string;
  trustTitle: string;
  trustImage: string;
  trustAlt: string;
  trustCode: string;
  showTrust: boolean;
  copyright: string;
}

export interface ImageOptimizationSettings {
  maxLongEdge: number;
  quality: number;
  targetBytes: number;
}
