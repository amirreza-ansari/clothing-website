"use client";

import { useEffect, useId, useRef, useState } from "react";
import SectionHeading from "./SectionHeading";
import ProductCard from "@/components/catalog/ProductCard";
import type { Product } from "@/types/product";

import CarouselArrows from "@/components/landing/CarouselArrows";

interface ProductCarouselProps {
  title: string;
  section: string;
  products: Product[];
}

export default function ProductCarousel({
  title,
  section,
  products,
}: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const railId = useId();
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const rail = scrollRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(() => setOverflow(rail.scrollWidth > rail.clientWidth + 1));
    observer.observe(rail);
    return () => observer.disconnect();
  }, [products.length]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    }
  };

  if (!products.length) return null;
  return (
    <section className="my-6 sm:my-10" aria-label={title}>
      <SectionHeading title={title} label={section === "bestsellers" ? "انتخاب خریداران" : "از کاتالوگ فروشگاه"} href={`/products?section=${section}`} />

        <div className="relative">
          <div
            id={railId}
            ref={scrollRef}
            tabIndex={0}
            aria-label={`فهرست افقی ${title}`}
            className="flex snap-x snap-mandatory gap-2 sm:gap-4 overflow-x-auto overscroll-x-contain py-1 sm:py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((product) => (
              <div key={product._id} className="w-[min(72vw,16rem)] shrink-0 snap-start sm:w-60 lg:w-[min(17rem,calc((100%-3rem)/4))]">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          {overflow && <CarouselArrows
            onPrevious={() => scroll("right")}
            onNext={() => scroll("left")}
            previousLabel="محصول قبلی"
            nextLabel="محصول بعدی"
            controls={railId}
          />}
        </div>

    </section>
  );
}
