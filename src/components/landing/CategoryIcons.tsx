/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
"use client";
import SectionHeading from "./SectionHeading";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  Laptop,
  Monitor,
  Mouse,
  Headphones,
  Cable,
  Gamepad2,
  Tablet,
  HardDrive,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CategoryTree as Category } from "@/types/category";
import CarouselArrows from "@/components/landing/CarouselArrows";
const icons: Record<string, LucideIcon> = {
  Laptop,
  Monitor,
  Mouse,
  Headphones,
  Cable,
  Gamepad2,
  Tablet,
  HardDrive,
};
function flatten(rows: Category[]): Category[] {
  return rows.flatMap((row) => [row, ...flatten(row.children ?? [])]);
}
export default function CategoryIcons({
  title = "دسته‌بندی محصولات",
  initialCategories,
}: {
  title?: string;
  initialCategories: Category[];
}) {
  const categories = flatten(initialCategories)
    .filter((c) => c.showOnHome !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const rail = useRef<HTMLDivElement>(null);
  const railId = useId();
  const [isScrollable, setIsScrollable] = useState(false);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;

    const updateOverflow = () => {
      setIsScrollable(element.scrollWidth > element.clientWidth + 1);
    };

    updateOverflow();
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(element);
    window.addEventListener("resize", updateOverflow);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateOverflow);
    };
  }, [categories.length]);

  function scroll(direction: number) {
    rail.current?.scrollBy({
      left: direction * 300,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  if (!categories.length) return null;
  return (
    <section className="shop-categories" aria-label={title}>
      <SectionHeading title={title} label="مسیرهای خرید" href="/products" action="همه محصولات" />
      <div className="relative">
        <div
          id={railId}
          ref={rail}
          tabIndex={0}
          aria-label="فهرست افقی دسته‌بندی‌ها"
          className={`flex snap-x snap-mandatory gap-3 overscroll-x-contain py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4 ${isScrollable ? "overflow-x-auto" : "overflow-x-hidden"}`}
        >
          {categories.map((category) => {
            const Icon = icons[category.icon ?? ""] ?? Laptop;
            return (
              <Link
                key={category._id}
                href={`/category/${encodeURIComponent(category.slug)}`}
                className="shop-category group"
              >
                <div className="shop-category-art">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="size-full object-contain p-2 sm:p-3"
                      loading="lazy"
                    />
                  ) : (
                    <Icon className="size-7 text-primary sm:size-10" />
                  )}
                </div>
                <span className="text-sm font-semibold leading-6">
                  {category.name}
                </span>
              </Link>
            );
          })}
          {!categories.length && (
            <p className="text-sm text-muted-foreground">
              هنوز دسته‌بندی‌ای برای نمایش ثبت نشده است.
            </p>
          )}
        </div>
        {isScrollable && categories.length > 0 && (
          <CarouselArrows
            onPrevious={() => scroll(1)}
            onNext={() => scroll(-1)}
            previousLabel="دسته‌بندی‌های قبلی"
            nextLabel="دسته‌بندی‌های بعدی"
            controls={railId}
            // Center on the 96px image: 8px rail + 8px card padding + 48px.
            centerClassName="top-16"
          />
        )}
      </div>
    </section>
  );
}
