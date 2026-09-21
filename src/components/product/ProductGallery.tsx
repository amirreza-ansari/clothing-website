"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import ProductImage from "@/components/catalog/ProductImage";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

interface ProductGalleryProps { images: string[]; name: string; brand: string }

export default function ProductGallery({ images, name }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const index = Math.min(activeIndex, Math.max(0, images.length - 1));
  const goTo = (next: number) => { setZoomed(false); setActiveIndex(next); };
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-square sm:rounded-3xl border border-border/70 bg-white">
        <button type="button" disabled={!images.length} onClick={() => setZoomed((value) => !value)} aria-label={zoomed ? "کوچک‌نمایی تصویر" : "بزرگنمایی تصویر"} aria-pressed={zoomed} className="absolute inset-0">
          <ProductImage src={images[index]} alt={name} sizes="(max-width: 1024px) 100vw, 40vw" priority zoomed={zoomed} />
        </button>
        {images.length > 0 && <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs text-white"><ZoomIn className="size-4" />بزرگنمایی تصویر</div>}
        {images.length > 1 && <>
          <button type="button" onClick={() => goTo((index - 1 + images.length) % images.length)} aria-label="تصویر قبلی" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border bg-card/90 p-2"><ChevronRight className="size-5" /></button>
          <button type="button" onClick={() => goTo((index + 1) % images.length)} aria-label="تصویر بعدی" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border bg-card/90 p-2"><ChevronLeft className="size-5" /></button>
        </>}
      </div>
      {images.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto overscroll-x-contain pb-1 sm:mt-4 sm:gap-3">
        {images.map((src, thumbnail) => (
          <button key={`${src}:${thumbnail}`} type="button" onClick={() => goTo(thumbnail)} aria-label={`تصویر ${formatNumber(thumbnail + 1)}`} aria-pressed={thumbnail === index} className={cn("relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl border-2 sm:w-24 bg-muted", thumbnail === index ? "border-primary ring-2 ring-primary/20" : "border-border")}>
            <ProductImage src={src} alt="" sizes="100px" />
          </button>
        ))}
      </div>}
    </div>
  );
}
