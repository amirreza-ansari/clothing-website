"use client";

import Image from "next/image";
import Link from "next/link";

import type { SiteContent } from "@/types/site-content";
export default function BrandGrid({
  brands,
  title = "برندهای محبوب",
}: {
  brands: SiteContent["brands"];
  title?: string;
}) {
  return (
    <section dir="rtl" className="my-12">
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
        <Link
          href="/brands"
          className="text-sm font-medium text-primary transition-colors hover:text-primary/80"
        >
          مشاهده همه برندها
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-3 sm:gap-4 lg:grid-cols-8">
        {brands.map((brand) => (
          <Link
            key={brand.name}
            href={brand.href}
            className="group relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-border/60 bg-card transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {/* logo image with fallback */}
            <div className="relative flex h-10 w-10 items-center justify-center sm:h-12 sm:w-12">
              <Image
                src={brand.image || "/images/website-icon.png"}
                unoptimized
                alt={brand.name}
                fill
                sizes="48px"
                className="object-contain transition-all duration-300 group-hover:scale-110 dark:invert-[var(--brand-invert,0)]"
                onError={(e) => {
                  // graceful fallback: hide broken image, show text below
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>

            <span className="text-[11px] font-semibold tracking-wide text-muted-foreground transition-colors group-hover:text-foreground sm:text-xs">
              {brand.name}
            </span>

            {/* subtle hover highlight */}
            <div className="absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
