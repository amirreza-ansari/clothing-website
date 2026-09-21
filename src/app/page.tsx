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
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const c = await getSiteContent();
  return { title: `${c.storeName} | ${c.tagline}`, description: c.description };
}
export default async function HomePage() {
  const [content, brands, brandCategories] = await Promise.all([getSiteContent(), getBrands(), getBrandCategories()]);
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-7xl px-3 py-3 sm:px-4 sm:py-6">
        {content.sections
          .filter((s) => s.visible)
          .map((section) => {
            switch (section.id) {
              case "hero":
                return <HeroCarousel key={section.id} slides={content.hero} />;
              case "categories":
                return <CategoryIcons key={section.id} title={section.title} />;
              case "popular":
              case "bestsellers":
                return (
                  <ProductCarousel
                    key={section.id}
                    title={section.title}
                    section={section.id}
                    limit={section.limit}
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
                    limit={section.limit}
                  />
                );
              case "brands":
                return (
                  <BrandGrid
                    key={section.id}
                    brands={brands.filter((b) => b.active && b.showOnHome)}
                    categories={brandCategories}
                    title={section.title}
                  />
                );
              case "trust":
                return <TrustBadges key={section.id} badges={content.trust} />;
              default:
                return null;
            }
          })}
      </main>
      <Footer />
    </div>
  );
}
