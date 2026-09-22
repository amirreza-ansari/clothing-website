/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
"use client";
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
import { useResource } from "@/hooks/use-resource";
import RequestError from "@/components/feedback/RequestError";
import CarouselArrows from "@/components/landing/CarouselArrows";
interface Category {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  icon: string | null;
  showOnHome?: boolean;
  order?: number;
  children?: Category[];
}
function isCategories(value: unknown): value is Category[] {
  return (
    Array.isArray(value) &&
    value.every(
      (v) =>
        v &&
        typeof v === "object" &&
        typeof v._id === "string" &&
        typeof v.name === "string" &&
        typeof v.slug === "string" &&
        (!v.children || isCategories(v.children)),
    )
  );
}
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
}: {
  title?: string;
}) {
  const { data, loading, error, retry } = useResource(
    "/api/categories/tree",
    isCategories,
  );
  const categories = flatten(data ?? [])
    .filter((c) => c.showOnHome !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const rail = useRef<HTMLDivElement>(null);
  const railId = useId();
  const [isScrollable, setIsScrollable] = useState(false);

  useEffect(() => {
    const element = rail.current;
    if (!element || loading) return;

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
  }, [categories.length, loading]);

  function scroll(direction: number) {
    rail.current?.scrollBy({
      left: direction * 300,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  return (
    <section className="my-6 sm:my-10" aria-label={title}>
      <div className="mb-3 sm:mb-5">
        <h2 className="text-base font-extrabold sm:text-2xl">{title}</h2>
      </div>
      {error ? (
        <RequestError message={error} onRetry={retry} />
      ) : (
        <div className="relative">
          <div
            id={railId}
            ref={rail}
            tabIndex={0}
            aria-label="فهرست افقی دسته‌بندی‌ها"
            className={`flex snap-x snap-mandatory gap-2 overscroll-x-contain py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6 ${isScrollable ? "overflow-x-auto" : "overflow-x-hidden"}`}
          >
            {loading
              ? Array.from({ length: 8 }, (_, i) => (
                  <div
                    key={i}
                    className="animate-pulse motion-reduce:animate-none h-24 w-[76px] shrink-0 rounded-2xl sm:h-36 sm:w-28 bg-muted"
                  />
                ))
              : categories.map((category) => {
                  const Icon = icons[category.icon ?? ""] ?? Laptop;
                  return (
                    <Link
                      key={category._id}
                      href={`/category/${category.slug}`}
                      className={`group flex shrink-0 snap-start flex-col items-center gap-2 rounded-xl p-1 text-center sm:gap-3 sm:p-2 ${isScrollable ? "w-[76px] sm:w-32" : "min-w-[76px] flex-1 sm:min-w-28"}`}
                    >
                      <div className="relative flex size-16 items-center justify-center overflow-hidden rounded-2xl sm:size-24 sm:rounded-3xl border border-border/70 bg-card shadow-card transition-transform group-hover:-translate-y-1 group-hover:border-primary/40">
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
                      <span className="text-[11px] font-medium leading-5 sm:text-sm sm:font-bold sm:leading-6">
                        {category.name}
                      </span>
                    </Link>
                  );
                })}
            {!loading && !categories.length && (
              <p className="text-sm text-muted-foreground">
                هنوز دسته‌بندی‌ای برای نمایش ثبت نشده است.
              </p>
            )}
          </div>
          {!loading && isScrollable && categories.length > 0 && (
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
      )}
    </section>
  );
}
