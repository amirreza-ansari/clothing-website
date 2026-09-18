"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import { useResource } from "@/hooks/use-resource";
import { isProductList } from "@/lib/catalog/contracts";
import RequestError from "@/components/feedback/RequestError";
import { ProductSkeletons } from "@/components/feedback/Loading";
import Link from "next/link";

interface ProductCarouselProps {
  title: string;
  section: string;
  limit?: number;
}

export default function ProductCarousel({ title, section, limit = 12 }: ProductCarouselProps) {
  const { data, loading, error, retry } = useResource(
    `/api/products/featured?section=${encodeURIComponent(section)}&limit=${limit}`, isProductList,
  );
  const products = data ?? [];
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (loading) {
    return (
      <section className="my-12">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">{title}</h2>
        </div>
        <ProductSkeletons count={5} carousel />
      </section>
    );
  }

  return (
    <section className="my-12">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <div className="flex gap-2">
          <button
            onClick={() => scroll("right")}
            className="flex size-9 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:bg-muted"
            aria-label="محصول قبلی"
          >
            <ChevronRight className="size-5" />
          </button>
          <button
            onClick={() => scroll("left")}
            className="flex size-9 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:bg-muted"
            aria-label="محصول بعدی"
          >
            <ChevronLeft className="size-5" />
          </button>
        </div>
      </div>

      {error ? <RequestError message={error} onRetry={retry} /> : products.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">هنوز محصولی در این بخش موجود نیست.</p>
      ) : <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {products.map((product) => (
          <div key={product._id} className="w-64 shrink-0">
            <ProductCard product={product} />
          </div>
        ))}
      </div>}

      <div className="mt-6 text-center">
        <Link
          href={`/products?section=${section}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </Link>
      </div>
    </section>
  );
}
