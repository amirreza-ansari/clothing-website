/* eslint-disable @next/next/no-img-element -- Brand logos use administrator-managed URLs. */
"use client";
import { useState } from "react";
import Link from "next/link";
import { brandMatchesCategory } from "@/lib/brand-utils";
import type { Brand, BrandCategory } from "@/types/brand";
export default function BrandBrowser({ brands, categories, compact = false }: { brands: Brand[]; categories: BrandCategory[]; compact?: boolean }) {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const visible = brands.filter((b) => b.active && brandMatchesCategory(b, category, categories) && `${b.label} ${b.name}`.toLowerCase().includes(query.toLowerCase()));
  const groups = categories.filter((c) => brands.some((b) => b.categoryIds.includes(c.id)));
  return <div className="space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex flex-1 flex-wrap gap-2" aria-label="دسته‌بندی برندها">
        <button type="button" aria-pressed={!category} onClick={() => setCategory("")} className={`rounded-full border px-4 py-2 text-sm ${!category ? "border-primary bg-primary text-white" : "border-border bg-card"}`}>همه برندها</button>
        {groups.map((c) => <button type="button" key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`rounded-full border px-4 py-2 text-sm ${category === c.id ? "border-primary bg-primary text-white" : "border-border bg-card"}`}>{c.name}</button>)}
      </div>
      {!compact && <input aria-label="جستجوی برند" placeholder="جستجوی برند…" value={query} onChange={(e) => setQuery(e.target.value)} className="rounded-xl border border-border bg-card px-4 py-3 text-sm" />}
    </div>
    <div className={`grid gap-3 ${compact ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
      {visible.map((brand) => <Link key={brand.id} href={`/products?brands=${encodeURIComponent(brand.name.toLowerCase())}${category && categories.find((c) => c.id === category)?.slug ? `&category=${encodeURIComponent(categories.find((c) => c.id === category)!.slug!)}` : ""}`} className="group flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-5 text-center transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-primary">
        <div className="flex size-16 items-center justify-center rounded-xl bg-white p-2">{brand.image ? <img src={brand.image} alt="" className="size-full object-contain" /> : <span className="text-2xl font-black text-primary">{brand.label.slice(0, 1)}</span>}</div>
        <span className="text-sm font-bold group-hover:text-primary">{brand.label}</span>
        {!compact && <span className="text-xs text-muted-foreground">مشاهده محصولات <span aria-hidden="true">←</span></span>}
      </Link>)}
    </div>
    {!visible.length && <p className="py-8 text-center text-sm text-muted-foreground">برندی با این مشخصات پیدا نشد.</p>}
  </div>;
}
