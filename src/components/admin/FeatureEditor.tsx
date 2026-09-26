"use client";
import { Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { MAX_PRODUCT_ATTRIBUTES } from "@/types/product";
export type Feature = { label: string; value: string };
const templates: Record<string, string[]> = {
  "پرینتر": ["نوع چاپ", "فناوری چاپ", "چاپ دورو", "سایز کاغذ", "نوع اتصال"],
  "ماوس": ["نوع اتصال", "دقت حسگر", "تعداد کلیدها", "منبع تغذیه"],
  "کیبورد": ["نوع اتصال", "نوع سوییچ", "نورپردازی", "چیدمان کلیدها"],
  "مانیتور": ["اندازه صفحه", "وضوح تصویر", "نرخ نوسازی", "نوع پنل"],
  "هدفون": ["نوع اتصال", "میکروفون", "عمر باتری", "حذف نویز"],
};
export default function FeatureEditor({ value, onChange }: { value: Feature[]; onChange: (features: Feature[]) => void }) {
  const container = useRef<HTMLDivElement>(null);
  function add(labels: string[]) {
    onChange([...value, ...labels.filter((label) => !label || !value.some((f) => f.label === label)).slice(0, MAX_PRODUCT_ATTRIBUTES - value.length).map((label) => ({ label, value: "" }))]);
    requestAnimationFrame(() => container.current?.querySelector<HTMLInputElement>(`[data-feature-index="${value.length}"]`)?.focus());
  }
  return <div className="space-y-4" ref={container}>
    <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">شروع با الگو:</span>{Object.entries(templates).map(([name, labels]) => <button key={name} type="button" disabled={value.length >= MAX_PRODUCT_ATTRIBUTES} onClick={() => add(labels)} className="rounded-full border border-border px-3 py-1.5 text-xs hover:border-primary hover:text-primary">{name}</button>)}</div>
    {!value.length && <p className="rounded-xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">ویژگی‌های دلخواه این محصول را اضافه کنید؛ مانند جنس، ابعاد یا نوع اتصال.</p>}
    {value.map((feature, index) => <div className="flex items-start gap-2 rounded-xl bg-background p-3" key={index}>
      <span className="pt-3 text-xs text-muted-foreground">{(index + 1).toLocaleString("fa-IR")}</span>
      <div className="grid flex-1 gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs text-muted-foreground"><span>نام ویژگی</span><input data-feature-index={index} aria-label={`نام ویژگی ${(index + 1).toLocaleString("fa-IR")}`} value={feature.label} maxLength={80} required placeholder="مثلاً نوع اتصال" onChange={(e) => onChange(value.map((f, i) => i === index ? { ...f, label: e.target.value } : f))} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" /></label>
        <label className="space-y-1 text-xs text-muted-foreground"><span>مقدار</span><input aria-label={`مقدار ویژگی ${(index + 1).toLocaleString("fa-IR")}`} value={feature.value} maxLength={300} required placeholder="مثلاً بی‌سیم" onChange={(e) => onChange(value.map((f, i) => i === index ? { ...f, value: e.target.value } : f))} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" /></label>
      </div>
      <button type="button" aria-label={`حذف ویژگی ${(index + 1).toLocaleString("fa-IR")}`} onClick={() => onChange(value.filter((_, i) => i !== index))} className="mt-5 rounded-lg p-2 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
    </div>)}
    <button type="button" disabled={value.length >= MAX_PRODUCT_ATTRIBUTES} onClick={() => add([""])} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 py-3 text-sm font-bold text-primary disabled:opacity-40"><Plus className="size-4" />افزودن ویژگی ({value.length.toLocaleString("fa-IR")} از {MAX_PRODUCT_ATTRIBUTES.toLocaleString("fa-IR")})</button>
  </div>;
}
