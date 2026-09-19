"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Search, LoaderCircle } from "lucide-react";
import type { BlogProduct } from "@/types/blog";
import BlogImage from "@/components/blog/BlogImage";
import { formatToman } from "@/lib/format";

export default function ProductPicker({
  onSelect,
  onClose,
  disabled,
}: {
  onSelect: (product: BlogProduct) => void;
  onClose: () => void;
  disabled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    query: string;
    products: BlogProduct[];
    error: string;
  }>({ query: "", products: [], error: "" });
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const loading = Boolean(query.trim()) && query !== result.query;
  const products = !loading && query.trim() ? result.products : [];
  const error = !loading && query.trim() ? result.error : "";

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/admin/blog/products?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "جستجوی محصولات انجام نشد.");
        if (!controller.signal.aborted)
          setResult({ query, products: data.products, error: "" });
      } catch (error) {
        if (!controller.signal.aborted)
          setResult({
            query,
            products: [],
            error:
              error instanceof Error
                ? error.message
                : "جستجوی محصولات انجام نشد.",
          });
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, attempt]);
  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, result]);

  return (
    <div className="space-y-3">
      <label htmlFor={`${id}-input`} className="block text-sm font-bold">
        جستجوی محصول
      </label>
      <div className="relative">
        <Search
          size={18}
          className="pointer-events-none absolute right-3 top-3 text-muted-foreground"
        />
        <input
          ref={input}
          id={`${id}-input`}
          role="combobox"
          autoComplete="off"
          maxLength={120}
          className="!pr-10"
          placeholder="نام، مدل یا برند محصول را بنویسید…"
          aria-autocomplete="list"
          aria-expanded={products.length > 0}
          aria-controls={`${id}-results`}
          aria-activedescendant={
            products[active] ? `${id}-option-${active}` : undefined
          }
          aria-describedby={`${id}-status`}
          disabled={disabled}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (["Enter", "Escape", "ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              e.stopPropagation();
            }
            if (disabled) return;
            if (e.key === "Escape") onClose();
            if (e.key === "Enter" && products[active])
              onSelect(products[active]);
            if (e.key === "ArrowDown" && products.length)
              setActive((n) => (n + 1) % products.length);
            if (e.key === "ArrowUp" && products.length)
              setActive((n) => (n - 1 + products.length) % products.length);
          }}
        />
      </div>
      <div
        id={`${id}-status`}
        role="status"
        className="flex items-center gap-2 text-xs text-muted-foreground"
      >
        {loading ? (
          <>
            <LoaderCircle className="size-4 animate-spin" /> در حال جستجو…
          </>
        ) : error ? (
          error
        ) : !query.trim() ? (
          "با نوشتن نام محصول، نتیجه‌ها اینجا نمایش داده می‌شوند."
        ) : products.length ? (
          "برای درج کارت، یک محصول را انتخاب کنید."
        ) : (
          "محصولی پیدا نشد؛ عبارت دیگری را امتحان کنید."
        )}
      </div>
      {error && (
        <button
          type="button"
          disabled={disabled}
          className="admin-secondary"
          onClick={() => {
            setResult({ query: "", products: [], error: "" });
            setAttempt((n) => n + 1);
          }}
        >
          تلاش دوباره
        </button>
      )}
      <div
        ref={list}
        id={`${id}-results`}
        role="listbox"
        aria-label="نتایج جستجوی محصولات"
        aria-busy={loading}
        className={
          products.length
            ? "max-h-80 overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-lg"
            : ""
        }
      >
        {products.map((product, index) => (
          <button
            key={product.id}
            id={`${id}-option-${index}`}
            type="button"
            role="option"
            aria-selected={active === index}
            disabled={disabled}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(index)}
            onClick={() => onSelect(product)}
            className={`flex w-full items-center gap-3 rounded-lg p-3 text-right ${active === index ? "bg-primary/10 ring-1 ring-inset ring-primary/30" : "hover:bg-muted"}`}
          >
            <BlogImage
              src={product.image}
              alt=""
              className="size-14 shrink-0 rounded-lg bg-white object-contain p-1"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold leading-6">
                {product.name}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {product.stock > 0
                  ? formatToman(product.finalPrice)
                  : "ناموجود"}
              </span>
            </span>
            <span className="shrink-0 text-xs font-bold text-primary">
              درج کارت
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={disabled}
        className="admin-secondary"
        onClick={onClose}
      >
        بستن
      </button>
    </div>
  );
}
