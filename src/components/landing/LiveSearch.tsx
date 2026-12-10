"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, PackageSearch, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import ProductImage from "@/components/catalog/ProductImage";
import { isProductList } from "@/lib/catalog/contracts";
import { fetchJson } from "@/lib/http";
import { formatToman } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

import type { CategoryTree } from "@/types/category";

function categoryMatches(rows: CategoryTree[], query: string): CategoryTree[] {
  const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[\s‌-]+/g, "");
  return rows.flatMap(row => [...(normalize(row.name + " " + row.slug).includes(normalize(query)) ? [row] : []), ...categoryMatches(row.children ?? [], query)]);
}

export default function LiveSearch({ autoFocus = false, categories }: { autoFocus?: boolean; categories?: CategoryTree[] }) {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false);
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; products: Product[]; error?: string } | null>(null);
  const query = value.trim();
  const key = `${query}:${attempt}`;
  const expanded = open && query.length > 0;
  const current = result?.key === key ? result : null;
  const products = current?.products ?? [];
  const groups = expanded && categories ? categoryMatches(categories, query).slice(0, 3) : [];
  const allResults = `/products?q=${encodeURIComponent(query)}`;

  useEffect(() => {
    if (!expanded || composing) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchJson(`/api/products/search?q=${encodeURIComponent(query)}`, isProductList, controller.signal, 10000)
        .then((products) => {
          if (!controller.signal.aborted) setResult({ key, products });
        }, (error: Error) => {
          if (!controller.signal.aborted) setResult({ key, products: [], error: error.message });
        });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, key, expanded, composing]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  return (
    <form role="search" className="relative" onSubmit={(event) => {
      event.preventDefault();
      if (!query || composing) return;
      setOpen(false);
      router.push(allResults);
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); }
    }}>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input ref={input} role="combobox" aria-label="جستجوی محصولات" aria-autocomplete="list"
          aria-expanded={expanded} aria-controls={expanded ? `${id}-results` : undefined}
          aria-activedescendant={expanded && products[active] ? `${id}-${active}` : undefined}
          autoComplete="off" autoFocus={autoFocus} maxLength={120} value={value}
          placeholder="نام محصول، مدل یا برند را جستجو کنید…"
          className="h-12 w-full rounded-2xl border-border bg-muted/60 pr-12 pl-12 text-sm transition-colors focus:bg-card"
          onChange={(event) => { setValue(event.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") { event.preventDefault(); setOpen(false); setActive(-1); }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault(); setOpen(true);
              if (products.length) setActive((index) => event.key === "ArrowDown"
                ? (index + 1) % products.length : (index <= 0 ? products.length - 1 : index - 1));
            }
            if (event.key === "Enter" && expanded && products[active]) {
              event.preventDefault(); setOpen(false);
              router.push(`/product/${encodeURIComponent(products[active].slug)}`);
            }
          }} />
        {query && <button type="button" aria-label="پاک کردن جستجو" className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
          onClick={() => { setValue(""); setActive(-1); input.current?.focus(); }}><X className="size-4" /></button>}
      </div>
      {expanded && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-black/10">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted-foreground">
            <span>پیشنهادهای جستجو</span><Search className="size-4" aria-hidden="true" />
          </div>
          <div role="status" aria-live="polite">
            {!current ? <p className="flex items-center gap-2 p-5 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />در حال جستجو…</p>
              : current.error ? <div className="p-5 text-sm"><p>{current.error}</p><button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 font-bold text-primary">تلاش دوباره</button></div>
              : !products.length ? <div className="space-y-2 p-6 text-center"><PackageSearch className="mx-auto size-8 text-muted-foreground" /><p className="text-sm font-bold">محصولی پیدا نشد</p><p className="text-xs text-muted-foreground">نام دیگری از محصول یا برند را امتحان کنید.</p></div>
              : <span className="sr-only">{products.length.toLocaleString("fa-IR")} پیشنهاد پیدا شد</span>}
          </div>
          <ul id={`${id}-results`} role="listbox" aria-label="محصولات پیشنهادی" aria-busy={!current} className="max-h-[min(24rem,50dvh)] overflow-y-auto overscroll-contain p-1.5">
            {products.map((product, index) => (
              <li key={product._id} role="presentation">
                <Link id={`${id}-${index}`} role="option" aria-selected={active === index} tabIndex={-1}
                  href={`/product/${encodeURIComponent(product.slug)}`} prefetch={false}
                  onMouseEnter={() => setActive(index)} onClick={() => setOpen(false)}
                  className={cn("flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-muted", active === index && "bg-muted")}>
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-white"><ProductImage src={product.images[0]} alt="" sizes="64px" /></span>
                  <span className="min-w-0 flex-1"><span className="block line-clamp-2 text-sm font-semibold leading-6">{product.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground"><bdi>{product.brand}</bdi> · {product.stock > 0 ? formatToman(product.finalPrice) : "ناموجود"}</span>
                  </span><ArrowLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {!!groups.length && <nav aria-label="دسته‌های مرتبط" className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2 text-xs"><span>دسته‌ها:</span>{groups.map(row => <Link className="rounded-md bg-muted px-2 py-2 font-semibold" key={row._id} href={`/category/${encodeURIComponent(row.slug)}`}>{row.name}</Link>)}</nav>}
          <Link href={allResults} onClick={() => setOpen(false)} className="flex items-center justify-between gap-2 border-t border-border bg-primary/5 px-4 py-3.5 text-xs font-bold text-primary">
            <span className="truncate">همه نتایج برای «{query}»</span><ArrowLeft className="size-4 shrink-0" />
          </Link>
        </div>
      )}
    </form>
  );
}
