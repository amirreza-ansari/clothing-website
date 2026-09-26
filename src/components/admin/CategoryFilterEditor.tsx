"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { DEFAULT_FILTER_SETTINGS, SPEC_FIELDS, propertyLabel, type CategoryFilterSettings, type CatalogFilterMeta, type FilterRule } from "@/lib/catalog/filter-config";

export default function CategoryFilterEditor({ categoryId, initial = DEFAULT_FILTER_SETTINGS }: { categoryId?: string; initial?: CategoryFilterSettings }) {
  const [settings, setSettings] = useState(initial);
  const [meta, setMeta] = useState<CatalogFilterMeta>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attribute, setAttribute] = useState("");
  const [source, setSource] = useState("");
  function update(index: number, patch: Partial<FilterRule>) {
    setSettings((current) => ({ ...current, rules: current.rules.map((rule, i) => i === index ? { ...rule, ...patch } : rule) }));
  }
  function add(key: string) {
    if (!key || settings.rules.some((rule) => rule.key === key) || settings.rules.length >= 100) return;
    setSettings((current) => ({ ...current, rules: [...current.rules, { key, label: propertyLabel(key), enabled: true, values: [] }] }));
    setAttribute(""); setSource("");
  }
  function move(index: number, offset: number) {
    const rules = [...settings.rules];
    [rules[index], rules[index + offset]] = [rules[index + offset], rules[index]];
    setSettings({ ...settings, rules });
  }
  async function discover() {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/admin/categories/${categoryId}/filters`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "دریافت ویژگی‌ها ممکن نشد.");
      setMeta(data);
    } catch (error) { setError(error instanceof Error ? error.message : "دریافت ویژگی‌ها ممکن نشد."); }
    finally { setLoading(false); }
  }
  const choices = new Map(Object.entries(SPEC_FIELDS).map(([key, label]) => [`spec:${key}`, label as string]));
  meta?.properties.forEach((facet) => choices.set(facet.key, facet.label));
  settings.rules.forEach((rule) => choices.delete(rule.key));
  return <section className="my-5 space-y-4 rounded-xl border border-border p-4">
    <input type="hidden" name="filterSettings" value={JSON.stringify(settings)} />
    <h3 className="font-bold">فیلترهای این دسته‌بندی</h3>
    <p className="text-xs leading-6 text-muted-foreground">ویژگی‌ها از محصولات این دسته و زیرمجموعه‌های آن خوانده می‌شوند. تنظیمات فقط روی صفحه همین دسته اعمال می‌شود. برند، رنگ و محدوده قیمت همیشه از محصولات به‌روز می‌شوند.</p>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.autoDiscover} onChange={(event) => setSettings({ ...settings, autoDiscover: event.target.checked })} />نمایش خودکار ویژگی‌های جدید محصولات</label>
    <p className="text-xs leading-6 text-muted-foreground">فیلترهای زیر به ترتیب نمایش داده می‌شوند. مقادیر جدید محصولات به فیلترهای فعال اضافه می‌شوند؛ با خاموش کردن گزینه بالا فقط فیلترهای تعریف‌شده نمایش داده می‌شوند.</p>
    {categoryId && <button type="button" onClick={discover} disabled={loading} className="admin-secondary">{loading ? "در حال دریافت…" : "دریافت ویژگی‌های محصولات"}</button>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {meta && <p role="status" className="text-xs text-muted-foreground">{meta.properties.length.toLocaleString("fa-IR")} ویژگی و {meta.colors.length.toLocaleString("fa-IR")} رنگ یافت شد.</p>}
    {settings.rules.map((rule, index) => <div key={rule.key} className="space-y-3 rounded-xl bg-muted/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">ویژگی محصول: {propertyLabel(rule.key)}</span>
        <div className="flex gap-1">
          <button type="button" aria-label={`بالا بردن ${rule.label}`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-2 disabled:opacity-30"><ArrowUp className="size-4" /></button>
          <button type="button" aria-label={`پایین بردن ${rule.label}`} disabled={index === settings.rules.length - 1} onClick={() => move(index, 1)} className="rounded p-2 disabled:opacity-30"><ArrowDown className="size-4" /></button>
          <button type="button" aria-label={`حذف تنظیمات ${rule.label}`} onClick={() => setSettings({ ...settings, rules: settings.rules.filter((_, i) => i !== index) })} className="rounded p-2 text-destructive"><Trash2 className="size-4" /></button>
        </div>
      </div>
      <label className="block space-y-1 text-xs"><span>عنوان فیلتر</span><input aria-label={`عنوان فیلتر ${index + 1}`} required maxLength={80} value={rule.label} onChange={(event) => update(index, { label: event.target.value })} /></label>
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={rule.enabled} onChange={(event) => update(index, { enabled: event.target.checked })} />نمایش این فیلتر</label>
      <label className="block space-y-1 text-xs"><span>مقادیر اولویت‌دار (اختیاری؛ هر مقدار در یک خط)</span><textarea rows={3} aria-label={`مقادیر فیلتر ${index + 1}`} defaultValue={rule.values.join("\n")} onChange={(event) => update(index, { values: event.target.value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean) })} /></label>
      <p className="text-xs leading-6 text-muted-foreground">مقدار باید دقیقاً با ویژگی محصول برابر باشد. مقدار بدون محصول با شمارش صفر نمایش داده می‌شود. حذف تنظیمات، فیلتر را به حالت خودکار برمی‌گرداند؛ برای مخفی کردن، نمایش را خاموش کنید.</p>
    </div>)}
    <div className="flex items-end gap-2">
      <label className="min-w-0 flex-1 space-y-1 text-xs"><span>انتخاب ویژگی موجود</span><select value={source} onChange={(event) => setSource(event.target.value)}><option value="">انتخاب ویژگی</option>{[...choices].map(([key, label]) => <option key={key} value={key}>{label}{key.startsWith("spec:") ? " (مشخصات پایه)" : ""}</option>)}</select></label>
      <button type="button" disabled={!source || settings.rules.length >= 100} onClick={() => add(source)} className="admin-secondary"><Plus className="size-4" />افزودن</button>
    </div>
    <div className="flex items-end gap-2">
      <label className="min-w-0 flex-1 space-y-1 text-xs"><span>نام دقیق ویژگی دلخواه محصول</span><input maxLength={80} placeholder="مثلاً نوع چاپ" value={attribute} onChange={(event) => setAttribute(event.target.value)} /></label>
      <button type="button" disabled={!attribute.trim() || settings.rules.some((rule) => rule.key === `attribute:${attribute.trim()}`) || settings.rules.length >= 100} onClick={() => add(`attribute:${attribute.trim()}`)} className="admin-secondary"><Plus className="size-4" />افزودن</button>
    </div>
    <p className="text-xs leading-6 text-muted-foreground">برای ساخت فیلتر جدید، همین نام ویژگی و مقدار آن را در ویرایش محصول وارد کنید؛ تعریف فیلتر به‌تنهایی مشخصات محصول را تغییر نمی‌دهد. تغییرات با دکمه ذخیره دسته‌بندی ثبت می‌شوند.</p>
  </section>;
}
