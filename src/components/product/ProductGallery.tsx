"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Images } from "lucide-react";
import { Dialog } from "radix-ui";
import ProductImage from "@/components/catalog/ProductImage";
import ProductImageViewer from "@/components/product/ProductImageViewer";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

interface ProductGalleryProps { images: string[]; name: string; brand: string }

const arrowClass = "absolute top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white/95 p-2.5 text-slate-700 shadow-sm transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none";

export default function ProductGallery({ images, name }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [initialGrid, setInitialGrid] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const index = Math.min(activeIndex, Math.max(0, images.length - 1));

  useEffect(() => {
    const rail = thumbnails.current;
    const selected = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !selected) return;
    const frame = rail.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    // Scroll only the rail, preserving the reader's position on the page.
    rail.scrollBy({ left: item.left < frame.left ? item.left - frame.left : Math.max(0, item.right - frame.right) });
  }, [index]);

  function showViewer(button: HTMLButtonElement, grid = false) {
    opener.current = button;
    setInitialGrid(grid);
    setOpen(true);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <section aria-label="تصاویر محصول" dir="rtl">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm sm:aspect-square sm:rounded-3xl">
          <button type="button" disabled={!images.length} onClick={(event) => showViewer(event.currentTarget)} aria-label="مشاهده تصاویر محصول" aria-haspopup="dialog" className="group absolute inset-0 cursor-zoom-in rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary disabled:cursor-default">
            <span className="absolute inset-5 sm:inset-7">
              <ProductImage src={images[index]} alt={name} sizes="(max-width: 640px) 90vw, (max-width: 1024px) 80vw, 35vw" priority />
            </span>
            {images.length > 0 && <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition group-hover:border-primary/30 group-hover:text-primary motion-reduce:transition-none"><Expand className="size-4" />نمایش تمام‌صفحه</span>}
          </button>
          {images.length > 0 && <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-slate-100/95 px-3 py-1.5 text-xs tabular-nums text-slate-600">{formatNumber(index + 1)} از {formatNumber(images.length)}</span>}
          {images.length > 1 && <>
            <button type="button" onClick={() => setActiveIndex((index - 1 + images.length) % images.length)} aria-label="تصویر قبلی" className={cn(arrowClass, "right-3")}><ChevronRight className="size-5" /></button>
            <button type="button" onClick={() => setActiveIndex((index + 1) % images.length)} aria-label="تصویر بعدی" className={cn(arrowClass, "left-3")}><ChevronLeft className="size-5" /></button>
          </>}
        </div>
        {images.length > 1 && <>
          <div ref={thumbnails} className="mt-3 flex gap-2 overflow-x-auto overscroll-x-contain p-1 sm:mt-4 sm:gap-3" aria-label="انتخاب تصویر محصول">
            {images.map((src, thumbnail) => (
              <button key={`${src}:${thumbnail}`} type="button" onClick={() => setActiveIndex(thumbnail)} aria-label={`تصویر ${formatNumber(thumbnail + 1)}`} aria-pressed={thumbnail === index} className={cn("relative size-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none sm:size-24", thumbnail === index ? "border-primary ring-2 ring-primary/15" : "border-border/70 hover:border-primary/50")}>
                <span className="absolute inset-1"><ProductImage src={src} alt="" sizes="96px" /></span>
              </button>
            ))}
          </div>
          <button type="button" onClick={(event) => showViewer(event.currentTarget, true)} aria-haspopup="dialog" className="mt-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary"><Images className="size-4" />مشاهده همه تصاویر<span className="text-muted-foreground">({formatNumber(images.length)})</span></button>
        </>}
      </section>
      {open && images.length > 0 && <ProductImageViewer images={images} name={name} index={index} onIndexChange={setActiveIndex} initialGrid={initialGrid} onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus({ preventScroll: true }); }} />}
    </Dialog.Root>
  );
}
