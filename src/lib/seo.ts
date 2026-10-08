import type { Metadata } from "next";
import { siteOrigin } from "@/lib/site-origin";
import type { ProductDetail } from "@/types/product-detail";
import type { SiteContent } from "@/types/site-content";
import { productPath } from "@/lib/urls";

export const STORE_NAME = "لپ ایران";
export const HOME_TITLE = "لپ ایران | فروشگاه لپ‌تاپ، سخت‌افزار و لوازم جانبی";
export type SearchValues = Record<string, string | string[] | undefined>;

/** This Next.js build passes encoded page segments; metadata segments are already decoded. */
export function decodePageSegment(value: string): string | null {
  try { return decodeURIComponent(value); } catch { return null; }
}

export function paginatedTitle(title: string, page: number): string {
  return page > 1 ? `${title} — صفحه ${page.toLocaleString("fa-IR")}` : title;
}

export function searchValues(values: SearchValues): URLSearchParams {
  const result = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) value.forEach(item => result.append(key, item));
    else if (value !== undefined) result.set(key, value);
  }
  return result;
}

export function absoluteUrl(path: string): string {
  return new URL(path, siteOrigin()).href;
}

export function pageMetadata({ title, description, path, image, noindex = false }: {
  title: string; description: string; path: string; image?: string; noindex?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  const images = [{ url: absoluteUrl(image || "/images/website-icon.png"), alt: title }];
  return {
    title, description, alternates: { canonical: url },
    robots: process.env.DEPLOYMENT_ENV !== "production"
      ? { index: false, follow: false }
      : noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { type: "website", locale: "fa_IR", siteName: STORE_NAME, title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images: images.map(i => i.url) },
  };
}

const tracking = /^(utm_[a-z_]+|gclid|fbclid|dclid|msclkid)$/i;
/** Keep filtered pages self-canonical and noindex; never canonicalize page 2 to page 1. */
export function listingPolicy(path: string, params: URLSearchParams) {
  const canonical = new URLSearchParams();
  let noindex = false;
  for (const [key, value] of params) {
    if (tracking.test(key)) continue;
    if (key === "page" && Number(value) === 1) continue;
    if (key !== "page") noindex = true;
    canonical.append(key, value);
  }
  canonical.sort();
  return { path: `${path}${canonical.size ? `?${canonical}` : ""}`, noindex };
}

export function validPage(params: URLSearchParams): number | null {
  if (!params.has("page")) return 1;
  const values = params.getAll("page");
  if (values.length !== 1 || !/^[1-9][0-9]*$/.test(values[0])) return null;
  const page = Number(values[0]);
  return Number.isSafeInteger(page) && page <= 1_000_000 ? page : null;
}

export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function productDescription(product: ProductDetail): string {
  return product.seoDescription || product.description?.replace(/\s+/g, " ").slice(0, 300)
    || `مشخصات و قیمت ${product.name} در لپ ایران؛ ${product.highlights.map(s => `${s.label}: ${s.value}`).slice(0, 3).join("، ")}. گارانتی: ${product.warranty}.`;
}

export function productSchema(product: ProductDetail, reviewCount = 0, rating = 0) {
  const url = absoluteUrl(productPath(product.slug));
  return {
    "@context": "https://schema.org", "@type": "Product", "@id": `${url}#product`,
    name: product.name, url, description: product.description || productDescription(product),
    image: product.images.map(absoluteUrl), brand: { "@type": "Brand", name: product.brand },
    ...(product.finalPrice > 0 && Number.isSafeInteger(product.finalPrice * 10) ? { offers: {
      "@type": "Offer", url, priceCurrency: "IRR", price: product.finalPrice * 10,
      availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
      seller: { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: STORE_NAME },
    } } : {}),
    ...(reviewCount > 0 && rating >= 1 && rating <= 5 ? { aggregateRating: {
      "@type": "AggregateRating", ratingValue: rating, reviewCount, bestRating: 5, worstRating: 1,
    } } : {}),
  };
}

export function breadcrumbSchema(items: { label: string; href?: string }[], path: string) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem", position: i + 1, name: item.label,
      item: absoluteUrl(item.href || path),
    })),
  };
}

export function organizationSchema(content: Pick<SiteContent, "phone" | "email" | "address" | "description" | "blog">) {
  const phone = content.phone?.trim() || process.env.SUPPORT_PHONE?.trim();
  const email = content.email?.trim() || process.env.SUPPORT_EMAIL?.trim();
  const sameAs = [...new Set((content.blog?.socials ?? []).flatMap(({ url }) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && !parsed.username && !parsed.password ? [parsed.href] : [];
    } catch { return []; }
  }))];
  return {
    "@type": "Organization", "@id": absoluteUrl("/#organization"), name: STORE_NAME,
    alternateName: ["لپ‌ایران", "Lapiran"], url: absoluteUrl("/"),
    logo: absoluteUrl("/images/website-icon.png"), description: content.description,
    ...(phone && /^\+?[0-9]{8,15}$/.test(phone) ? { telephone: phone } : {}),
    ...(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { email } : {}),
    ...(content.address?.trim() ? { address: content.address.trim() } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"),
    name: STORE_NAME, alternateName: ["لپ‌ایران", "Lapiran"], inLanguage: "fa-IR",
    publisher: { "@id": absoluteUrl("/#organization") },
  };
}

export function webpageSchema(path: string, name: string, description: string, type = "WebPage") {
  const url = absoluteUrl(path);
  return {
    "@type": type, "@id": `${url}#webpage`, url, name, description, inLanguage: "fa-IR",
    isPartOf: { "@id": absoluteUrl("/#website") }, about: { "@id": absoluteUrl("/#organization") },
  };
}

export function collectionSchema(path: string, name: string, products: { name: string; slug: string }[]) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org", "@graph": [
      { ...webpageSchema(path, name, name, "CollectionPage"), mainEntity: { "@id": `${url}#products` } },
      { "@type": "ItemList", "@id": `${url}#products`, numberOfItems: products.length,
        itemListElement: products.map((product, index) => ({
          "@type": "ListItem", position: index + 1, name: product.name, url: absoluteUrl(productPath(product.slug)),
        })),
      },
    ],
  };
}
