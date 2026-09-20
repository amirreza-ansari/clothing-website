"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { productImageSourceUrl } from "@/lib/product-image-url";
import type { ProductAiImage, ProductAiImageResult } from "@/types/product-ai";

export function ProductAiImages({ description, images, disabled, onAdd, onImportingChange }: {
  description: string;
  images: string[];
  disabled: boolean;
  onAdd: (url: string) => void;
  onImportingChange: (busy: boolean) => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [searching, setSearching] = useState(true);
  const [suggestions, setSuggestions] = useState<ProductAiImage[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState<string | null>(null);
  const [imported, setImported] = useState<Record<string, string>>({});
  const [broken, setBroken] = useState<string[]>([]);
  const importLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    async function search() {
      setSearching(true);
      setSuggestions([]);
      setWarnings([]);
      setError(null);
      setBroken([]);
      try {
        const response = await fetch("/api/admin/products/ai/images", {
          method: "POST", headers: { "Content-Type": "application/json" },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(55000)]),
          body: JSON.stringify({ description }),
        });
        const data = await response.json() as ProductAiImageResult & { error?: string };
        if (!response.ok) throw new Error(data.error || "جستجوی تصاویر انجام نشد.");
        if (!Array.isArray(data.images) || !Array.isArray(data.warnings)) throw new Error("پاسخ جستجوی تصاویر معتبر نبود.");
        if (controller.signal.aborted) return;
        setSuggestions(data.images.filter((image) => productImageSourceUrl(image.url) && productImageSourceUrl(image.sourceUrl)).slice(0, 6));
        setWarnings(data.warnings);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error && !["TypeError", "SyntaxError", "TimeoutError"].includes(error.name)
          ? error.message : "جستجوی تصاویر انجام نشد. دوباره تلاش کنید.");
      } finally { if (!controller.signal.aborted) setSearching(false); }
    }
    // Defer dispatch so Strict Mode's setup/cleanup probe cannot send two paid searches.
    const timer = window.setTimeout(() => void search(), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [description, attempt]);

  async function addImage(suggestion: ProductAiImage) {
    if (disabled || importLock.current) return;
    importLock.current = true;
    setImporting(suggestion.url);
    onImportingChange(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/product-images/import", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(60000), body: JSON.stringify({ url: suggestion.url }),
      });
      const data = await response.json() as { image?: { url: string }; error?: string };
      if (!response.ok || !data.image?.url) throw new Error(data.error || "ذخیره تصویر انجام نشد.");
      onAdd(data.image.url);
      setImported((current) => ({ ...current, [suggestion.url]: data.image!.url }));
    } catch (error) {
      setError(error instanceof Error && !["TypeError", "SyntaxError", "TimeoutError"].includes(error.name)
        ? error.message : "دریافت تصویر انجام نشد. دوباره تلاش کنید.");
    } finally {
      importLock.current = false;
      setImporting(null);
      onImportingChange(false);
    }
  }

  return <section aria-label="تصاویر پیشنهادی محصول" className="space-y-3 rounded-xl border border-primary/20 bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-sm font-bold"><ImagePlus className="size-4" />تصاویر پیشنهادی محصول</h3>
      <Button type="button" size="sm" variant="outline" disabled={disabled || searching || Boolean(importing)} onClick={() => setAttempt((value) => value + 1)}>
        <RefreshCw className="size-4" />جستجوی دوباره تصاویر
      </Button>
    </div>
    <p className="text-xs leading-6 text-muted-foreground">اولویت با عکس‌های دارای پس‌زمینه سفید یا شفاف است؛ اگر پیدا نشوند، عکس‌های محصول با زمینه‌های دیگر پیشنهاد می‌شوند. مدل، رنگ و اجازه استفاده را بررسی کنید. زمینه عکس‌ها حفظ می‌شود و فقط بخش‌های شفاف روی سفید قرار می‌گیرند.</p>
    {searching && <p role="status" className="flex items-center gap-2 text-sm"><LoaderCircle className="size-4 animate-spin" />در حال یافتن تصاویر محصول با پس‌زمینه سفید و بررسی کیفیت؛ می‌توانید اطلاعات فرم را بررسی کنید...</p>}
    {warnings.map((warning, index) => <p key={index} role="status" className="text-sm leading-6 text-muted-foreground">{warning}</p>)}
    {error && <p role="alert" className="text-sm leading-6 text-destructive">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {suggestions.map((suggestion, index) => {
        const added = images.includes(imported[suggestion.url]) || images.includes(suggestion.url);
        const failed = broken.includes(suggestion.url);
        return <figure key={suggestion.url} className="min-w-0 overflow-hidden rounded-lg border border-border p-3">
          {failed ? <div className="flex aspect-[4/3] items-center justify-center rounded bg-muted p-3 text-center text-xs">پیش‌نمایش در دسترس نیست؛ منبع تصویر را بررسی کنید.</div>
            : <img src={suggestion.url} alt={`تصویر پیشنهادی ${index + 1}`} referrerPolicy="no-referrer" loading="lazy"
              className="aspect-[4/3] w-full rounded bg-white object-contain" onError={() => setBroken((current) => [...current, suggestion.url])} />}
          <figcaption className="mt-3 space-y-3">
            <a href={suggestion.sourceUrl} target="_blank" rel="noopener noreferrer" className="block break-words text-xs text-primary underline"
              title={suggestion.title}>مشاهده منبع تصویر <span dir="ltr">({new URL(suggestion.sourceUrl).hostname})</span></a>
            <Button type="button" size="sm" variant={added ? "outline" : "default"} className="w-full" disabled={disabled || Boolean(importing) || added}
              onClick={() => void addImage(suggestion)} aria-label={`افزودن تصویر پیشنهادی ${(index + 1).toLocaleString("fa-IR")}`}>
              {importing === suggestion.url ? <><LoaderCircle className="size-4 animate-spin" />در حال ذخیره تصویر...</> : added ? "به تصاویر محصول اضافه شد" : "افزودن به تصاویر محصول"}
            </Button>
          </figcaption>
        </figure>;
      })}
    </div>
  </section>;
}
