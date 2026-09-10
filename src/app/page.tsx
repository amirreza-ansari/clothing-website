import Navbar from "@/components/landing/Navbar";
import HeroCarousel from "@/components/landing/HeroCarousel";
import CategoryIcons from "@/components/landing/CategoryIcons";
import ProductCarousel from "@/components/landing/ProductCarousel";
import PromoBanners from "@/components/landing/PromoBanners";
import AmazingDeals from "@/components/landing/AmazingDeals";
import BrandGrid from "@/components/landing/BrandGrid";
import TrustBadges from "@/components/landing/TrustBadges";
import Footer from "@/components/landing/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="mx-auto max-w-7xl px-4 py-8">
        <HeroCarousel />
        
        <CategoryIcons />
        
        <ProductCarousel 
          title="محبوب‌ترین لپ‌تاپ‌ها" 
          section="popular" 
          limit={10} 
        />
        
        <PromoBanners />
        
        <AmazingDeals />
        
        <ProductCarousel 
          title="پرفروش‌ترین محصولات" 
          section="bestsellers" 
          limit={10} 
        />
        
        <BrandGrid />
        
        <TrustBadges />
      </main>
      
      <Footer />
    </div>
  );
}
