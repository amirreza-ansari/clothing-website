"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Grid2X2, X, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog } from "radix-ui";
import ProductImage from "@/components/catalog/ProductImage";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ProductImageViewerProps {
  images: string[];
  name: string;
  index: number;
  onIndexChange: (index: number) => void;
  initialGrid: boolean;
  onCloseAutoFocus: (event: Event) => void;
}

const controlClass = "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none";

export default function ProductImageViewer({ images, name, index, onIndexChange, initialGrid, onCloseAutoFocus }: ProductImageViewerProps) {
  const [grid, setGrid] = useState(initialGrid);
  const thumbnails = useRef<HTMLDivElement>(null);
  const gridToggle = useRef<HTMLButtonElement>(null);
  const gridItems = useRef<HTMLDivElement>(null);
  const previousGrid = useRef(initialGrid);

  function navigate(next: number) {
    onIndexChange((next + images.length) % images.length);
  }

  useEffect(() => {
    const rail = thumbnails.current;
    const selected = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (rail && selected) {
      const frame = rail.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      rail.scrollBy({ left: item.left < frame.left ? item.left - frame.left : Math.max(0, item.right - frame.right) });
    }
    if (previousGrid.current !== grid) {
      if (grid) gridItems.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
      else gridToggle.current?.focus();
    }
    previousGrid.current = grid;
  }, [index, grid]);

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[110] bg-black" />
      <Dialog.Content dir="rtl" onCloseAutoFocus={onCloseAutoFocus} onKeyDown={(event) => {
        if (grid || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          navigate(index + (event.key === "ArrowLeft" ? 1 : -1));
        }
      }} className="fixed inset-0 z-[111] flex h-dvh flex-col gap-3 overflow-hidden bg-black px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] text-white outline-none sm:gap-5 sm:px-6 [@media(max-height:500px)]:gap-2">
        <header className="flex shrink-0 items-center gap-3">
          <div className="min-w-0 flex-1">
            <Dialog.Title className="truncate text-sm font-medium text-white/85 sm:text-base">{name}</Dialog.Title>
            <Dialog.Description className="sr-only">گالری تصاویر محصول؛ برای جابه‌جایی از کلیدهای جهت‌نما و برای بستن از کلید Escape استفاده کنید.</Dialog.Description>
            <p role="status" aria-live="polite" aria-atomic="true" className="mt-1 text-xs tabular-nums text-white/50">تصویر {formatNumber(index + 1)} از {formatNumber(images.length)}</p>
          </div>
          <Dialog.Close className={controlClass} aria-label="بستن نمایش تصاویر"><X className="size-5" /></Dialog.Close>
        </header>

        {grid ? <div ref={gridItems} role="group" aria-label="همه تصاویر محصول" className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 auto-rows-min grid-cols-2 content-start gap-3 overflow-y-auto overscroll-contain p-1 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {images.map((src, imageIndex) => <button key={`${src}:${imageIndex}`} type="button" aria-label={`نمایش تصویر ${formatNumber(imageIndex + 1)}`} aria-pressed={imageIndex === index} onClick={() => { onIndexChange(imageIndex); setGrid(false); }} className={cn("relative aspect-square overflow-hidden rounded-xl border-2 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white", imageIndex === index ? "border-primary ring-2 ring-primary/40" : "border-transparent hover:border-primary/60")}>
            <span className="absolute inset-2"><ProductImage src={src} alt={`${name}، تصویر ${formatNumber(imageIndex + 1)}`} sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 280px" /></span>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2 py-1 text-xs text-white">{formatNumber(imageIndex + 1)}</span>
          </button>)}
        </div> : <>
          <ZoomableImage imageKey={`${index}:${images[index]}`} src={images[index]} name={name} multiple={images.length > 1} onPrevious={() => navigate(index - 1)} onNext={() => navigate(index + 1)} />
          {images.length > 1 && <div ref={thumbnails} role="group" aria-label="تصاویر کوچک" className="mx-auto flex max-w-full shrink-0 gap-2 overflow-x-auto overscroll-x-contain rounded-2xl bg-white/10 p-2 sm:[@media(max-height:500px)]:max-w-[calc(100%-15rem)]">
            {images.map((src, imageIndex) => <button key={`${src}:${imageIndex}`} type="button" onClick={() => onIndexChange(imageIndex)} aria-label={`تصویر ${formatNumber(imageIndex + 1)}`} aria-pressed={imageIndex === index} className={cn("relative size-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:size-20 [@media(max-height:500px)]:size-12", imageIndex === index ? "border-primary ring-2 ring-primary/40" : "border-transparent opacity-65 transition hover:opacity-100 motion-reduce:transition-none")}>
              <ProductImage src={src} alt="" sizes="80px" />
            </button>)}
          </div>}
        </>}

        {images.length > 1 && <footer className={cn("flex shrink-0 justify-start", !grid && "sm:[@media(max-height:500px)]:absolute sm:[@media(max-height:500px)]:bottom-3 sm:[@media(max-height:500px)]:right-6")}>
          <button ref={gridToggle} type="button" onClick={() => setGrid(!grid)} aria-pressed={grid} className={cn(controlClass, "text-xs")}>
            {grid ? <ArrowRight className="size-4" /> : <Grid2X2 className="size-4" />}{grid ? "بازگشت به تصویر" : "همه تصاویر"}
          </button>
        </footer>}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

function ZoomableImage({ imageKey, src, name, multiple, onPrevious, onNext }: { imageKey: string; src: string; name: string; multiple: boolean; onPrevious: () => void; onNext: () => void }) {
  const [view, setView] = useState({ imageKey, zoomed: false, x: 0, y: 0 });
  // Reset the transform without remounting the focused image or navigation controls.
  if (view.imageKey !== imageKey) setView({ imageKey, zoomed: false, x: 0, y: 0 });
  const zoomed = view.imageKey === imageKey && view.zoomed;
  const pan = view.imageKey === imageKey ? view : { x: 0, y: 0 };
  const viewport = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; panX: number; panY: number } | null>(null);
  const suppressClick = useRef(false);

  function toggleZoom() {
    setView({ imageKey, zoomed: !zoomed, x: 0, y: 0 });
  }

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setView((position) => ({
        ...position,
        x: Math.max(-element.clientWidth / 2, Math.min(element.clientWidth / 2, position.x)),
        y: Math.max(-element.clientHeight / 2, Math.min(element.clientHeight / 2, position.y)),
      }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function finishGesture(event: PointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    suppressClick.current = Math.hypot(dx, dy) > 8;
    gesture.current = null;
    if (!zoomed && multiple && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) onNext();
      else onPrevious();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center">
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        <div className="relative aspect-square h-full max-h-[min(900px,calc(100vw-1.5rem))] max-w-full overflow-hidden rounded-xl bg-white">
          <button ref={viewport} type="button" aria-label={zoomed ? "کوچک‌نمایی تصویر" : "بزرگنمایی تصویر"} aria-pressed={zoomed} className={cn("relative block h-full w-full touch-none select-none overflow-hidden rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary", zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")} onDragStart={(event) => event.preventDefault()} onClick={(event) => {
            if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
            toggleZoom();
          }} onPointerDown={(event) => {
            if (event.button !== 0 || gesture.current) return;
            gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
            suppressClick.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
          }} onPointerMove={(event) => {
            const start = gesture.current;
            if (!start || start.id !== event.pointerId || !zoomed) return;
            const element = event.currentTarget;
            setView({
              imageKey, zoomed,
              x: Math.max(-element.clientWidth / 2, Math.min(element.clientWidth / 2, start.panX + event.clientX - start.x)),
              y: Math.max(-element.clientHeight / 2, Math.min(element.clientHeight / 2, start.panY + event.clientY - start.y)),
            });
          }} onPointerUp={finishGesture} onPointerCancel={() => { gesture.current = null; suppressClick.current = true; }}>
            <span className="pointer-events-none absolute inset-0" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomed ? 2 : 1})` }}>
              <ProductImage src={src} alt={name} sizes="(max-width: 640px) 200vw, 1800px" />
            </span>
          </button>
          {multiple && <>
            <button type="button" onClick={onPrevious} aria-label="تصویر قبلی" className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-md hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"><ChevronRight className="size-6" /></button>
            <button type="button" onClick={onNext} aria-label="تصویر بعدی" className="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-md hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"><ChevronLeft className="size-6" /></button>
          </>}
          <button type="button" onClick={toggleZoom} aria-label="بزرگنمایی دو برابر" aria-pressed={zoomed} className={cn(controlClass, "absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/70 text-xs hover:bg-black/85")}>
            {zoomed ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}{zoomed ? "اندازه اصلی" : "بزرگنمایی"}<span className="text-white/70">{zoomed ? "۱×" : "۲×"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
