import assert from "node:assert/strict";
import { test } from "node:test";
import { decodePageSegment, breadcrumbSchema, jsonLd, listingPolicy, pageMetadata, productSchema, searchValues, validPage, organizationSchema, collectionSchema } from "../src/lib/seo";
import { productPath, brandPath } from "../src/lib/urls";
import { sitemapSlice, sitemapXml } from "../src/lib/sitemap-xml";
import { sitemapSlug } from "../src/lib/sitemap-data";
import { parseAdminProductInput, serializeAdminProduct } from "../src/lib/product-admin";
import type { ProductDetail } from "../src/types/product-detail";
import { articleSchema, articleSeoTitle } from "../src/lib/blog/seo";
import { legacyPost } from "../src/lib/blog/content";
import { defaultSiteContent } from "../src/lib/site-defaults";

const product: ProductDetail = {
  _id: "fixture", name: "سرفیس", slug: "سرفیس+۹", englishName: "Surface", brand: "Microsoft",
  price: 123000, finalPrice: 110700, discountPercent: 10, stock: 2, images: ["/image.png"],
  colors: [], warranty: "گارانتی فروشگاه", seller: "لپ ایران", rating: 5, highlights: [], specs: [], breadcrumbs: [],
};

test("article metadata identifies Lapiran as publisher, avoids duplicate branding and uses actual images", () => {
  const post = legacyPost(defaultSiteContent.articles[0], 0, "2026-09-23T10:00:00.000Z");
  assert.equal(articleSeoTitle("راهنمای لپ‌تاپ | لپ ایران"), "راهنمای لپ‌تاپ | لپ ایران");
  assert.equal(articleSeoTitle("راهنمای لپ‌تاپ"), "راهنمای لپ‌تاپ | لپ ایران");
  const schema = articleSchema({ ...post, cover: "", tags: ["راهنمای خرید"] });
  assert.equal(schema.author["@type"], "Organization");
  assert.equal(schema.publisher.name, "لپ ایران");
  assert.equal(schema.mainEntityOfPage["@id"], schema.url);
  assert.equal(schema.image, undefined);
  assert.ok(schema.wordCount > 0);
  assert.deepEqual(schema.keywords, ["راهنمای خرید"]);
  assert.equal(articleSchema({ ...post, author: "نویسنده مهمان" }).author["@type"], "Person");
});

test("pagination keeps page-specific canonicals; filters/search are noindex and tracking is removed", () => {
  assert.deepEqual(listingPolicy("/products", new URLSearchParams("page=2&utm_source=test")), { path: "/products?page=2", noindex: false });
  assert.deepEqual(listingPolicy("/products", new URLSearchParams("page=1&gclid=abc")), { path: "/products", noindex: false });
  for (const query of ["q=surface", "brands=apple", "sort=cheapest", "minPrice=0", "limit=100", "section=deals"]) {
    assert.equal(listingPolicy("/products", new URLSearchParams(query)).noindex, true);
  }
  assert.equal(validPage(new URLSearchParams()), 1);
  for (const query of ["page=0", "page=-1", "page=1.5", "page=1&page=2", "page=NaN", "page=1000001"]) assert.equal(validPage(new URLSearchParams(query)), null);
  assert.equal(searchValues({ page: ["1", "2"], q: undefined }).toString(), "page=1&page=2");
});

test("metadata preserves staging noindex and product structured data uses actual payable IRR price", () => {
  const previousOrigin = process.env.APP_BASE_URL;
  const previousEnv = process.env.DEPLOYMENT_ENV;
  try {
    process.env.APP_BASE_URL = "https://lapiran.com";
    process.env.DEPLOYMENT_ENV = "production";
    const data = productSchema(product);
    assert.equal(data.offers?.price, 1107000);
    assert.equal(data.offers?.priceCurrency, "IRR");
    assert.equal(data.aggregateRating, undefined, "Do not publish the old admin rating as a review rating");
    assert.match(productSchema({ ...product, stock: 0 }).offers!.availability, /OutOfStock$/);
    assert.equal(productSchema({ ...product, finalPrice: 0 }).offers, undefined);
    assert.equal(productSchema(product, 3, 4.3).aggregateRating?.reviewCount, 3);
    assert.equal(data.url, "https://lapiran.com/product/%D8%B3%D8%B1%D9%81%DB%8C%D8%B3%2B%DB%B9");
    assert.equal(breadcrumbSchema([{ label: "خانه", href: "/" }, { label: "سرفیس" }], "/product/surface").itemListElement[1].item, "https://lapiran.com/product/surface");
    const options = { title: "لپ ایران", description: "فروشگاه", path: "/products?page=2" };
    assert.deepEqual(pageMetadata(options).robots, { index: true, follow: true });
    process.env.DEPLOYMENT_ENV = "staging";
    assert.deepEqual(pageMetadata(options).robots, { index: false, follow: false });
  } finally {
    if (previousOrigin === undefined) delete process.env.APP_BASE_URL; else process.env.APP_BASE_URL = previousOrigin;
    if (previousEnv === undefined) delete process.env.DEPLOYMENT_ENV; else process.env.DEPLOYMENT_ENV = previousEnv;
  }
});

test("JSON-LD cannot close its script and sitemap XML escapes URLs without inventing modification dates", () => {
  const unsafe = { description: "</script><script>alert(1)</script>" };
  assert.ok(!jsonLd(unsafe).includes("<"));
  assert.deepEqual(JSON.parse(jsonLd(unsafe)), unsafe);
  const xml = sitemapXml([{ url: 'https://lapiran.com/?a=1&b="2"' }, { url: "https://lapiran.com/blog/a", lastModified: "invalid" }]);
  assert.match(xml, /a=1&amp;b=&quot;2&quot;/);
  assert.ok(!xml.includes("lastmod"));
  assert.deepEqual(sitemapSlice(4, 7000, 0), { skip: 0, limit: 4996 });
  assert.deepEqual(sitemapSlice(4, 7000, 1), { skip: 4996, limit: 2004 });
  assert.deepEqual(sitemapSlice(7004, 100, 1), { skip: 0, limit: 100 });
  assert.equal(sitemapSlice(4, 7000, 2).limit, 0);
});

test("sitemap slugs are preserved exactly and invalid sitemap entries are omitted", () => {
  assert.equal(sitemapSlug("  Surface Laptop + 9  "), "  Surface Laptop + 9  ");
  assert.equal(sitemapSlug("+++"), null);
  assert.equal(sitemapSlug(null), null);
  const xml = sitemapXml([
    { url: "https://lapiran.com/product/surface-laptop-9" },
    { url: "" as unknown as string },
    { url: "not-a-url" },
  ]);
  assert.equal((xml.match(/<url>/g) || []).length, 1);
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
});

test("admin SEO fields are bounded, optional for existing clients, and survive serialization", () => {
  const input = { name: "محصول", slug: "sample", brand: "ASUS", categoryId: "507f1f77bcf86cd799439011", fixedPrice: 100, discountPercent: 0, stock: 1, specs: { attributes: [{ label: "نوع", value: "کیبورد" }] }, warranty: "گارانتی", rating: 0 };
  assert.equal(parseAdminProductInput(input).seoTitle, undefined);
  const parsed = parseAdminProductInput({ ...input, seoTitle: " عنوان ", seoDescription: "توضیح", description: "معرفی" });
  assert.equal(parsed.seoTitle, "عنوان");
  for (const [key, value] of [["seoTitle", "x".repeat(161)], ["seoDescription", {}], ["description", "x".repeat(12001)]]) assert.throws(() => parseAdminProductInput({ ...input, [String(key)]: value }));
  const result = serializeAdminProduct({ ...parsed, _id: "fixture", price: 100, createdAt: new Date(), updatedAt: new Date() });
  assert.equal(result.description, "معرفی");
  assert.equal(result.seoDescription, "توضیح");
});

test("page segments decode once, preserving plus and literal percent signs", () => {
  assert.equal(decodePageSegment(encodeURIComponent("سرفیس+۹")), "سرفیس+۹");
  assert.equal(decodePageSegment("discount%2520"), "discount%20");
  assert.equal(decodePageSegment("bad%"), null);
});

test("product URLs and sitemap slugs preserve punctuation, Unicode, case and spaces", () => {
  for (const slug of ["سرفیس+۹", "hp-omen-16-gaming-laptop hyper x", "surface-pro-9-keyboard+pen", "آل این وان dell", "discount%20", "MixedCase", "question?#", "folder/name"]) {
    assert.equal(decodePageSegment(productPath(slug).slice("/product/".length)), slug);
    assert.equal(sitemapSlug(slug), slug);
  }
  assert.equal(brandPath(" D-LINK "), "/brand/d-link");
  assert.equal(brandPath("مایکروسافت"), `/brand/${encodeURIComponent("مایکروسافت")}`);
});

test("organization uses the same verified support fallback and omits missing business facts", () => {
  const previous = { APP_BASE_URL: process.env.APP_BASE_URL, SUPPORT_PHONE: process.env.SUPPORT_PHONE, SUPPORT_EMAIL: process.env.SUPPORT_EMAIL };
  try {
    process.env.APP_BASE_URL = "https://lapiran.com";
    process.env.SUPPORT_PHONE = "09120000000";
    process.env.SUPPORT_EMAIL = "";
    const schema = organizationSchema(defaultSiteContent);
    assert.equal(schema.telephone, "09120000000");
    assert.equal(schema.address, undefined);
    assert.equal(schema.email, undefined);
    assert.equal(schema.sameAs, undefined);
    const list = collectionSchema("/brand/microsoft", "مایکروسافت", [{ name: "سرفیس", slug: "سرفیس+۹" }]);
    assert.equal(list["@graph"][1].itemListElement?.[0].url, `https://lapiran.com${productPath("سرفیس+۹")}`);
  } finally {
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
