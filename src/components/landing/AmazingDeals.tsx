"use client";

import { ChevronLeft, Flame } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import type { Product } from "@/types/product";
import Link from "next/link";

export default function AmazingDeals({ title = "پیشنهادهای شگفت‌انگیز", products }: { title?: string; products: Product[] }) {
  return (
    <section className="my-6 overflow-hidden sm:my-10 rounded-2xl bg-gradient-to-br from-[#0d1b3d] to-[#0d1117] p-3 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <div className="flex size-9 shrink-0 sm:size-12 items-center justify-center rounded-full bg-accent">
            <Flame className="size-5 text-accent-foreground sm:size-7" />
          </div>
          <div className="text-white">
            <h2 className="text-sm font-extrabold sm:text-2xl">{title}</h2>
            <p className="mt-1 text-[10px] text-white/70 sm:text-sm">محصولات منتخب با تخفیف ویژه</p>
          </div>
        </div>

        <Link
          href="/deals"
          className="flex min-h-11 shrink-0 items-center gap-1 text-[11px] font-medium text-white hover:underline sm:text-sm"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </Link>
      </div>

      {products.length === 0 ? (
        <p className="py-10 text-center text-white/80">در حال حاضر پیشنهاد ویژه‌ای موجود نیست.</p>
      ) : <div tabIndex={0} aria-label="فهرست افقی پیشنهادهای شگفت‌انگیز" className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4 lg:grid lg:grid-cols-4">
        {products.map((product) => (
          <div key={product._id} className="w-[clamp(148px,43vw,180px)] shrink-0 snap-start sm:w-60 lg:w-auto"><ProductCard product={product} /></div>
        ))}
      </div>}

    </section>
  );
}
