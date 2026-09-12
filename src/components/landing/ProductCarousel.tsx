"use client";

import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";

interface Product {
  _id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  stock: number;
  images: string[];
  specs: {
    cpu: string;
    gpu: string;
    ram: number;
    storage: string;
    screenSize: number;
  };
  warranty: string;
  badges: string[];
  rating: number;
  isFavorite?: boolean;
}

interface ProductCarouselProps {
  title: string;
  section: string;
  limit?: number;
}

export default function ProductCarousel({ title, section, limit = 12 }: ProductCarouselProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/products/featured?section=${section}&limit=${limit}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Featured products request failed with status ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setProducts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load products:", err);
        setLoading(false);
      });
  }, [section, limit]);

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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-96 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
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

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {products.map((product) => (
          <div key={product._id} className="w-64 shrink-0">
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <div className="mt-6 text-center">
        <a
          href={`/products?section=${section}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </a>
      </div>
    </section>
  );
}
