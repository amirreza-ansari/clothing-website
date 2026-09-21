"use client";

import { useId, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import { useResource } from "@/hooks/use-resource";
import { isProductList } from "@/lib/catalog/contracts";
import RequestError from "@/components/feedback/RequestError";
import { ProductSkeletons } from "@/components/feedback/Loading";
import Link from "next/link";
import CarouselArrows from "@/components/landing/CarouselArrows";

interface ProductCarouselProps {
  title: string;
  section: string;
  limit?: number;
}

export default function ProductCarousel({
  title,
  section,
  limit = 12,
}: ProductCarouselProps) {
  const { data, loading, error, retry } = useResource(
    `/api/products/featured?section=${encodeURIComponent(section)}&limit=${limit}`,
    isProductList,
  );
  const products = data ?? [];
  const scrollRef = useRef<HTMLDivElement>(null);
  const railId = useId();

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

  if (loading) {
    return (
      <section className="my-6 sm:my-10" aria-label={title}>
        <div className="mb-3 flex items-center justify-between sm:mb-4">
          <h2 className="text-base font-extrabold sm:text-2xl">{title}</h2>
        </div>
        <ProductSkeletons count={5} carousel />
      </section>
    );
  }

  return (
    <section className="my-6 sm:my-10" aria-label={title}>
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
        <h2 className="text-base font-extrabold sm:text-2xl">{title}</h2>
        <Link href={`/products?section=${section}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline sm:text-sm">
          مشاهده همه<ChevronLeft className="size-3.5" />
        </Link>
      </div>

      {error ? (
        <RequestError message={error} onRetry={retry} />
      ) : products.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
          هنوز محصولی در این بخش موجود نیست.
        </p>
      ) : (
        <div className="relative">
          <div
            id={railId}
            ref={scrollRef}
            tabIndex={0}
            aria-label={`فهرست افقی ${title}`}
            className="flex snap-x snap-mandatory gap-2 sm:gap-4 overflow-x-auto overscroll-x-contain py-1 sm:py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((product) => (
              <div key={product._id} className="w-[clamp(148px,43vw,180px)] shrink-0 snap-start sm:w-60">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          <CarouselArrows
            onPrevious={() => scroll("right")}
            onNext={() => scroll("left")}
            previousLabel="محصول قبلی"
            nextLabel="محصول بعدی"
            controls={railId}
          />
        </div>
      )}

    </section>
  );
}
