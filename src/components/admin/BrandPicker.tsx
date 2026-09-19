/* eslint-disable @next/next/no-img-element -- Brand logos use administrator-managed URLs. */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Brand } from "@/types/brand";
export default function BrandPicker({ brands, value, onChange }: { brands: Brand[]; value: string; onChange: (value: string) => void }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const selected = brands.find((b) => b.name === value);
  const filtered = brands.filter((b) => `${b.name} ${b.label}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-3">
    <div className="flex items-center justify-between"><span className="text-sm font-bold">برند محصول</span><Link href="/admin/brands" target="_blank" className="text-xs text-primary">مدیریت برندها ↗</Link></div>
    <input aria-label="جستجوی برند محصول" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجوی برند در دسته‌بندی انتخاب‌شده…" className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm" />
    <select id="brand" aria-label="برند" value={value} onChange={(e) => onChange(e.target.value)} required className="w-full rounded-xl border border-input bg-card px-3 py-3">
      <option value="">انتخاب برند</option>
      {selected && !filtered.includes(selected) && <option value={selected.name}>{selected.label}</option>}
      {filtered.map((b) => <option key={b.id} value={b.name}>{b.label}{!b.active ? " (غیرفعال؛ محصول فعلی)" : ""}</option>)}
    </select>
    <div className="flex max-h-48 flex-wrap gap-2 overflow-auto" aria-label="انتخاب تصویری برند">
      {filtered.map((b) => <button type="button" key={b.id} aria-pressed={value === b.name} onClick={() => onChange(b.name)} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${value === b.name ? "border-primary bg-primary/10 text-primary" : "border-border bg-card"}`}>{b.image && <img src={b.image} alt="" className="size-7 rounded bg-white object-contain p-1" />}{b.label}</button>)}
    </div>
    <button type="button" onClick={() => router.refresh()} className="text-xs text-primary">برند تازه‌ای ایجاد کرده‌اید؟ به‌روزرسانی فهرست</button>
    {!filtered.length && <p className="text-xs text-muted-foreground">برندی پیدا نشد. از بخش مدیریت برندها، برند را به این دسته‌بندی اضافه کنید.</p>}
  </div>;
}
