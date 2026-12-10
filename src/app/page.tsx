import { HomeJournal, HomeFaq, HomeReviews } from "@/components/landing/HomeJournal";
import FinderEntry from "@/components/landing/FinderEntry";
import RecentlyViewed from "@/components/landing/RecentlyViewed";
import { stockedBrands } from "@/lib/catalog/home";
import { Suspense } from "react";
import type { Product } from "@/types/product";
import { HOME_TITLE, pageMetadata, organizationSchema, websiteSchema, webpageSchema } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { getBrands, getBrandCategories } from "@/lib/brands";
import type { Metadata } from "next";
import Navbar from "@/components/landing/Navbar";
import HeroCarousel from "@/components/landing/HeroCarousel";
import CategoryIcons from "@/components/landing/CategoryIcons";
import ProductCarousel from "@/components/landing/ProductCarousel";
import PromoBanners from "@/components/landing/PromoBanners";
import AmazingDeals from "@/components/landing/AmazingDeals";
import BrandGrid from "@/components/landing/BrandGrid";
import TrustBadges from "@/components/landing/TrustBadges";
import Footer from "@/components/landing/Footer";
import { getSiteContent } from "@/lib/site-content";
import AboutPreview from "@/components/about/AboutPreview";
import { featuredProducts } from "@/lib/catalog/featured";
import { getCategoryTree } from "@/lib/catalog/category-tree";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const c = await getSiteContent();
  return pageMetadata({ title: HOME_TITLE, description: c.description, path: "/" });
}
export default async function HomePage() {
  const [content, brands, brandCategories, categoryTree, stockBrands] = await Promise.all([getSiteContent(), getBrands(), getBrandCategories(), getCategoryTree(), stockedBrands()]);
  const productSections = new Map(await Promise.all(content.sections
    .filter(section => section.visible && ["popular", "bestsellers", "deals"].includes(section.id))
    .map(async section => [section.id, await featuredProducts(section.id, section.limit)] as const)));
  const reserved = new Set<string>();
  const shelves = new Map<string, Product[]>();
  for (const key of ["deals", "bestsellers", "popular"]) {
    const rows = (productSections.get(key) ?? []).filter(item => !reserved.has(item._id) && (key !== "deals" || item.finalPrice < item.price));
    rows.forEach(item => reserved.add(item._id));
    shelves.set(key, rows);
  }
  const hasHero = content.sections.some(section => section.id === "hero" && section.visible) && content.hero.length > 0;
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        websiteSchema(), organizationSchema(content), webpageSchema("/", HOME_TITLE, content.description),
      ] }} />
      <Navbar categories={categoryTree} />
      <main className="shop-shell shop-home">
        {!hasHero && <h1>لپ ایران؛ فروشگاه لپ‌تاپ و تجهیزات دیجیتال</h1>}
        {content.sections
          .filter((s) => s.visible)
          .map((section) => {
            switch (section.id) {
              case "about":
                return <div key={section.id}><FinderEntry/><AboutPreview content={content} title={section.title} /></div>;
              case "hero":
                return !hasHero ? null : <div key={section.id} className="shop-opening"><HeroCarousel slides={content.hero}/>
                  {content.sections.some(row => row.id === "trust" && row.visible) && <TrustBadges badges={content.trust}/>}</div>;
              case "categories":
                return <CategoryIcons key={section.id} title={section.title} initialCategories={categoryTree} />;
              case "popular":
              case "bestsellers":
                return (
                  <ProductCarousel
                    key={section.id}
                    title={section.title}
                    section={section.id}
                    products={shelves.get(section.id) ?? []}
                  />
                );
              case "promos":
                return (
                  <PromoBanners key={section.id} banners={content.promos} />
                );
              case "deals":
                return (
                  <AmazingDeals
                    key={section.id}
                    title={section.title}
                    products={shelves.get(section.id) ?? []}
                  />
                );
              case "brands":
                return (
                  <BrandGrid
                    key={section.id}
                    brands={brands.filter((b) => b.active && b.showOnHome && stockBrands.has(b.name.trim().toLowerCase()))}
                    categories={brandCategories}
                    title={section.title}
                  />
                );
              case "trust":
                return hasHero ? null : <TrustBadges key={section.id} badges={content.trust} />;
              default:
                return null;
            }
          })}
        {!content.sections.some(section => section.id === "about" && section.visible) && <FinderEntry/>}
        <Suspense fallback={null}><HomeReviews/></Suspense>
        <Suspense fallback={null}><HomeJournal/></Suspense>
        <RecentlyViewed/>
        <HomeFaq faqs={content.faqs}/>
      </main>
      <Footer />
    </div>
  );
}
