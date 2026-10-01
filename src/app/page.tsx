import Link from "next/link";
import { absoluteUrl, HOME_TITLE, pageMetadata } from "@/lib/seo";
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
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const c = await getSiteContent();
  return pageMetadata({ title: HOME_TITLE, description: c.description, path: "/" });
}
export default async function HomePage() {
  const [content, brands, brandCategories] = await Promise.all([getSiteContent(), getBrands(), getBrandCategories()]);
  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"), name: "لپ ایران", alternateName: "لپ‌ایران", inLanguage: "fa-IR", publisher: { "@id": absoluteUrl("/#organization") } },
        { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: "لپ ایران", url: absoluteUrl("/"), logo: absoluteUrl("/images/website-icon.png"), ...(content.phone ? { telephone: content.phone } : {}), ...(content.email ? { email: content.email } : {}) },
      ] }} />
      <Navbar />
      <main className="mx-auto max-w-7xl px-3 py-3 sm:px-4 sm:py-6">
        <header className="mb-5 px-1"><h1 className="text-lg font-bold sm:text-2xl">لپ ایران؛ فروشگاه لپ‌تاپ، سخت‌افزار و لوازم جانبی</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">{content.description}</p></header>
        {content.sections
          .filter((s) => s.visible)
          .map((section) => {
            switch (section.id) {
              case "about":
                return <AboutPreview key={section.id} content={content} title={section.title} />;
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
        <section className="my-8 rounded-2xl border border-border p-5">
          <h2 className="text-lg font-bold">خرید از دسته‌بندی‌های لپ ایران</h2>
          <nav aria-label="دسته‌بندی‌های فروشگاه" className="mt-4 flex flex-wrap gap-3">
            {brandCategories.filter(c => c.slug).map(c => <Link key={c.id} href={`/category/${encodeURIComponent(c.slug!)}`} className="rounded-lg bg-muted px-3 py-2 text-sm text-primary">{c.name}</Link>)}
            <Link href="/products" className="rounded-lg bg-muted px-3 py-2 text-sm text-primary">همه محصولات</Link>
            <Link href="/blog" className="rounded-lg bg-muted px-3 py-2 text-sm text-primary">مجله و راهنمای خرید</Link>
          </nav>
        </section>
      </main>
      <Footer />
    </div>
  );
}
