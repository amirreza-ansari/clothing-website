"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Layers2 } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import type { Product } from "@/types/product";

interface SimilarProductsProps {
  products: Product[];
  categoryHref?: string;
}

export default function SimilarProducts({ products, categoryHref }: SimilarProductsProps) {
  const railRef = useRef<HTMLUListElement>(null);
  const [navigation, setNavigation] = useState({ previous: false, next: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const update = () => {
      const position = Math.abs(rail.scrollLeft);
      setNavigation({
        previous: position > 2,
        next: position < rail.scrollWidth - rail.clientWidth - 2,
      });
    };
    update();
    rail.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    return () => {
      rail.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [products]);

  const scroll = (direction: "previous" | "next") => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: (direction === "next" ? -1 : 1) * rail.clientWidth * 0.85,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  if (products.length === 0) return null;

  return (
    <section id="similar-products" aria-labelledby="similar-products-heading" className="mt-10 scroll-mt-48 rounded-3xl border border-primary/15 bg-gradient-to-bl from-primary/5 via-card to-card p-4 sm:p-6" dir="rtl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary" aria-hidden="true"><Layers2 className="size-5" /></span>
          <div>
            <h2 id="similar-products-heading" className="text-lg font-black sm:text-xl">محصولات مشابه</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground sm:text-sm">انتخاب‌های بیشتر، برای مقایسه‌ای بهتر</p>
          </div>
        </div>
        <div className="mr-auto flex items-center gap-3">
          {categoryHref && <Link href={categoryHref} className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-primary hover:underline sm:text-sm">همه محصولات این دسته<ArrowLeft className="size-4" aria-hidden="true" /></Link>}
          <div className="hidden items-center gap-2 sm:flex">
            <button type="button" aria-label="محصولات مشابه قبلی" aria-controls="similar-products-list" disabled={!navigation.previous} onClick={() => scroll("previous")} className="flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-30"><ChevronRight className="size-5" /></button>
            <button type="button" aria-label="محصولات مشابه بعدی" aria-controls="similar-products-list" disabled={!navigation.next} onClick={() => scroll("next")} className="flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-30"><ChevronLeft className="size-5" /></button>
          </div>
        </div>
      </div>
      <ul id="similar-products-list" ref={railRef} tabIndex={0} aria-label="فهرست محصولات مشابه" className="flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain rounded-xl px-1 pt-2 pb-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((product) => <li key={product._id} className="w-[72%] max-w-64 shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] sm:max-w-none md:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"><ProductCard product={product} /></li>)}
      </ul>
    </section>
  );
}
