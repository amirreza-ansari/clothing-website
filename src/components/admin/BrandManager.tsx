/* eslint-disable @next/next/no-img-element -- Brand logos use administrator-managed URLs. */
"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus, Search, Tags } from "lucide-react";
import ActionForm from "@/components/admin/ActionForm";
import MediaUpload from "@/components/admin/MediaUpload";
import { Field } from "@/components/admin/AdminUI";
import { saveBrand } from "@/app/admin/brand-actions";
import type { Brand } from "@/types/brand";
import type { AdminCategoryOption } from "@/types/admin";

function BrandFields({ brand, categories }: { brand?: Brand; categories: AdminCategoryOption[] }) {
  return <>
    {brand && <input type="hidden" name="id" value={brand.id} />}
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="نام اصلی برند"><input name="name" defaultValue={brand?.name} required maxLength={100} readOnly={!!brand} placeholder="مثلاً لاجیتک" /></Field>
      <Field label="نام نمایشی فارسی"><input name="label" defaultValue={brand?.label} required maxLength={100} placeholder="مثلاً لاجیتک" /></Field>
    </div>
    {brand && <p className="text-xs text-muted-foreground">نام اصلی برای حفظ ارتباط محصولات ثابت است؛ نام نمایشی قابل ویرایش است.</p>}
    <MediaUpload initialValue={brand?.image} hint="تصویر یا نشان برند · حداکثر ۱۰ مگابایت" />
    <fieldset className="rounded-xl border border-border p-4">
      <legend className="px-2 text-sm font-bold">دسته‌بندی‌های برند</legend>
      <p className="mb-3 text-xs text-muted-foreground">یک برند می‌تواند برای چند نوع محصول باشد. انتخاب دستهٔ مادر، زیرمجموعه‌ها را هم شامل می‌شود. بدون انتخاب، برند برای همهٔ محصولات است.</p>
      <div className="grid max-h-60 gap-3 overflow-y-auto sm:grid-cols-2">
        {categories.map((c) => <label key={c.value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categoryIds" value={c.value} defaultChecked={brand?.categoryIds.includes(c.value)} />{c.label}</label>)}
      </div>
      <Link href="/admin/categories" target="_blank" className="mt-4 inline-block text-xs font-bold text-primary">ایجاد دسته‌بندی محصول، مانند ماوس یا کیبورد ←</Link>
    </fieldset>
    <div className="flex flex-wrap items-center gap-5">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={brand?.active ?? true} />برند فعال</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showOnHome" defaultChecked={brand?.showOnHome ?? true} />نمایش در صفحه اصلی</label>
      <Field label="ترتیب نمایش"><input name="order" type="number" min={0} max={9999} defaultValue={brand?.order ?? 0} required /></Field>
    </div>
    <p className="text-xs text-muted-foreground">با غیرفعال کردن برند، محصولات قبلی حفظ می‌شوند و برند از انتخاب‌های جدید و ویترین پنهان می‌شود.</p>
  </>;
}
export default function BrandManager({ brands, categories }: { brands: Brand[]; categories: AdminCategoryOption[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const filtered = brands.filter((b) => `${b.name} ${b.label}`.toLowerCase().includes(query.toLowerCase()) && (!category || b.categoryIds.includes(category) || !b.categoryIds.length));
  return <div className="space-y-6">
    <details data-mentor="create" className="admin-panel group">
      <summary className="flex cursor-pointer items-center gap-2 font-bold text-primary"><Plus className="size-5" />افزودن برند جدید</summary>
      <ActionForm mentorId="brand" action={saveBrand} label="ایجاد برند" className="mt-6"><BrandFields categories={categories} /></ActionForm>
    </details>
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3"><Search className="size-4 text-muted-foreground" /><input aria-label="جستجوی برند" className="w-full bg-transparent py-3 outline-none" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی نام برند…" /></label>
      <select aria-label="فیلتر دسته‌بندی برند" className="rounded-xl border border-border bg-card px-3 py-3" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">همه دسته‌بندی‌ها</option>{categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
    </div>
    <p className="text-sm text-muted-foreground">{filtered.length.toLocaleString("fa-IR")} برند · برای ویرایش، برند را باز کنید.</p>
    <div className="space-y-3">{filtered.map((brand) => <details data-mentor-record={brand.id} key={`${brand.id}-${brand.image}-${brand.label}-${brand.active}-${brand.showOnHome}-${brand.order}-${brand.categoryIds.join()}`} className="admin-panel">
      <summary className="flex cursor-pointer items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-white p-2">{brand.image ? <img src={brand.image} alt="" className="size-full object-contain" /> : <Tags className="size-6 text-slate-400" />}</span>
        <span className="flex-1"><b className="block">{brand.label}</b><span className="mt-1 block text-xs text-muted-foreground">{brand.categoryIds.length ? categories.filter((c) => brand.categoryIds.includes(c.value)).map((c) => c.label.replace(/– /g, "")).join("، ") : "همه محصولات"}</span></span>
        <span className={`rounded-full px-3 py-1 text-xs ${brand.active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{brand.active ? "فعال" : "غیرفعال"}</span>
        {!brand.image && <span className="text-xs text-orange-600">نیاز به تصویر</span>}
      </summary>
      <ActionForm mentorId="brand" action={saveBrand} className="mt-6 border-t border-border pt-6"><BrandFields brand={brand} categories={categories} /></ActionForm>
    </details>)}</div>
    {!filtered.length && <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">برندی با این مشخصات پیدا نشد.</p>}
  </div>;
}
