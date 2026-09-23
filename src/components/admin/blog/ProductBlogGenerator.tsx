"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { BlogGenerationRequest, BlogGenerationStatus, BlogSource } from "@/types/blog-generation";

export default function ProductBlogGenerator({ productId, disabled, onSave, onBusyChange }: {
  productId?: string;
  disabled: boolean;
  onSave: () => Promise<{ id: string; version: string } | undefined>;
  onBusyChange: (busy: boolean) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [sources, setSources] = useState<BlogSource[]>([]);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [generation, setGeneration] = useState<BlogGenerationStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const pending = useRef<BlogGenerationRequest | null>(null);
  const starting = useRef(false);
  const generationId = generation?.id;
  const generationStatus = generation?.status;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/blog/generations${productId ? `?productId=${productId}` : ""}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]), cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setAvailable(data.available);
        if (!starting.current && !pending.current) {
          setGeneration(data.generation);
          onBusyChange(data.generation?.status === "running");
        }
      }).catch(() => { if (!controller.signal.aborted) setError("دریافت وضعیت ساخت مقاله انجام نشد. صفحه را تازه کنید."); });
    return () => controller.abort();
  }, [productId, onBusyChange]);

  useEffect(() => {
    if (!generationId || generationStatus !== "running") return;
    const id = generationId;
    const controller = new AbortController();
    let checking = false, stopped = false, delay = 5000;
    let timer: number | undefined;
    async function check() {
      if (checking || stopped || controller.signal.aborted || document.hidden) return;
      checking = true;
      try {
        const response = await fetch(`/api/admin/blog/generations?id=${id}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
        const data = await response.json();
        if (!response.ok) throw new Error();
        delay = 5000;
        if (data.generation) {
          setGeneration(data.generation);
          setError("");
          setUncertain(false);
          if (data.generation.status !== "running") {
            stopped = true;
            setBusy(false); onBusyChange(false); starting.current = false;
            if (data.generation.status === "completed") router.push(`/admin/blog/${data.generation.draftId}`);
          }
        }
      } catch {
        delay = Math.min(delay * 2, 30000);
        if (!controller.signal.aborted) setError("ارتباط قطع شده است؛ در حال بررسی نتیجه ساخت مقاله…");
      } finally {
        checking = false;
        if (!stopped && !controller.signal.aborted && !document.hidden) timer = window.setTimeout(check, delay);
      }
    }
    function resume() {
      window.clearTimeout(timer);
      if (!document.hidden) void check();
    }
    timer = window.setTimeout(check, delay);
    document.addEventListener("visibilitychange", resume);
    return () => { window.clearTimeout(timer); controller.abort(); document.removeEventListener("visibilitychange", resume); };
  }, [generationId, generationStatus, onBusyChange, router]);

  async function send(request: BlogGenerationRequest) {
    pending.current = request;
    try {
      const response = await fetch("/api/admin/blog/generations", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request),
        signal: AbortSignal.timeout(30000),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status >= 500 && !data.code) throw new Error(data.error);
        setError(data.error || "ساخت مقاله انجام نشد.");
        setGeneration(null); setUncertain(false);
        setBusy(false); onBusyChange(false); starting.current = false;
        return;
      }
      const next = data.generation as BlogGenerationStatus;
      setGeneration((current) => current?.id === next.id && current.status !== "running" ? current : next);
      setUncertain(false);
      if (next.status !== "running") {
        setBusy(false); onBusyChange(false); starting.current = false;
        if (next.status === "completed") router.push(`/admin/blog/${next.draftId}`);
      }
    } catch {
      // Do not invent a new key or save the product again after an ambiguous response.
      setUncertain(true); setBusy(false); onBusyChange(false); starting.current = false;
      setError("نتیجه درخواست هنوز مشخص نیست. با «بررسی و ادامه درخواست» همان درخواست را بازیابی کنید.");
    }
  }
  async function start(button: HTMLButtonElement) {
    if (starting.current || !button.form?.reportValidity()) return;
    starting.current = true;
    setBusy(true); onBusyChange(true); setError(""); setMessage("در حال ذخیره محصول…");
    setGeneration(null);
    let saved: Awaited<ReturnType<typeof onSave>>;
    try { saved = await onSave(); }
    catch { setError("ذخیره محصول انجام نشد. دوباره تلاش کنید."); }
    if (!saved) { setBusy(false); onBusyChange(false); starting.current = false; setMessage(""); return; }
    const request: BlogGenerationRequest = { productId: saved.id, productVersion: saved.version, idempotencyKey: crypto.randomUUID(), notes, sources };
    setMessage("محصول ذخیره شد. در حال نگارش مقاله و آماده‌سازی عنوان سئو، پرسش‌های متداول و پیوند محصول؛ این کار ممکن است چند دقیقه طول بکشد. با تازه‌کردن صفحه می‌توانید وضعیت را دوباره ببینید.");
    // Poll even if the POST connection is interrupted. Initial missing status is normal.
    setGeneration({ id: request.idempotencyKey, productId: saved.id, status: "running" });
    await send(request);
  }
  const running = busy || generation?.status === "running";
  const locked = disabled || running || uncertain;
  return (
    <section className="space-y-4 rounded-2xl border border-primary/25 bg-primary/5 p-5" aria-label="ساخت مقاله برای محصول">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold">مقاله برای این محصول</h2>
        <button type="button" className="admin-secondary" onClick={() => setOpen(!open)} aria-expanded={open} disabled={running}>
          {open ? "بستن تنظیمات مقاله" : "ساخت مقاله برای محصول"}
        </button>
      </div>
      <p className="text-sm leading-7">محصول ذخیره می‌شود و مقاله به‌صورت پیش‌نویس برای بازبینی باز خواهد شد. انتشار فقط با انتخاب شما انجام می‌شود.</p>
      {available === false && <p role="status" className="text-sm">ساخت مقاله فعال نیست؛ تنظیمات گپ‌جی‌پی‌تی برای نگارش مقاله باید فعال شود.</p>}
      {generation?.status === "completed" && <Link href={`/admin/blog/${generation.draftId}`} className="font-bold text-primary underline">باز کردن آخرین مقاله ساخته‌شده</Link>}
      {open && <div className="space-y-4">
        <p className="text-sm leading-7">جستجوی خودکار وب در دسترس نیست. برای استفاده از اطلاعات بیرونی، متن منبع معتبر و نشانی آن را وارد کنید. نشانی به‌تنهایی خوانده نمی‌شود. تصاویر از گالری همین محصول انتخاب می‌شوند.</p>
        <label className="block space-y-2 text-sm">
          <span>راهنمای نگارش (اختیاری)</span>
          <textarea className="w-full rounded-lg border border-input bg-card p-3" rows={3} maxLength={3000} value={notes} disabled={locked}
            placeholder="مثلاً مناسب دانشجویان؛ با تأکید بر کاربردهای روزمره و محدودیت‌ها" onChange={(e) => setNotes(e.target.value)} />
        </label>
        {sources.map((source, i) => <fieldset key={i} className="space-y-3 rounded-xl border border-border p-4" disabled={locked}>
          <legend className="px-2 text-sm font-bold">منبع {(i + 1).toLocaleString("fa-IR")}</legend>
          {([['title', 'عنوان منبع', 180], ['url', 'نشانی منبع', 2000], ['excerpt', 'متن منبع', 10000]] as const).map(([key, label, max]) => <label key={key} className="block space-y-1 text-sm">
            <span>{label}</span>
            {key === "excerpt" ? <textarea className="w-full rounded-lg border border-input bg-card p-2" rows={5} required maxLength={max} value={source[key]} onChange={(e) => setSources(sources.map((s, n) => n === i ? { ...s, [key]: e.target.value } : s))} />
              : <input className="w-full rounded-lg border border-input bg-card p-2" required maxLength={max} type={key === "url" ? "url" : "text"} dir={key === "url" ? "ltr" : undefined} value={source[key]} onChange={(e) => setSources(sources.map((s, n) => n === i ? { ...s, [key]: e.target.value } : s))} />}
          </label>)}
          <button type="button" className="text-sm text-destructive" onClick={() => setSources(sources.filter((_, n) => n !== i))}>حذف منبع</button>
        </fieldset>)}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="admin-secondary" disabled={locked || sources.length >= 5} onClick={() => setSources([...sources, { title: "", url: "", excerpt: "" }])}>افزودن منبع</button>
          <button type="button" className="admin-button" disabled={locked || available !== true} onClick={(e) => void start(e.currentTarget)}>
            {generation?.status === "failed" ? "ذخیره و تلاش دوباره" : generation?.status === "completed" ? "ذخیره و ساخت پیش‌نویس جدید" : "ذخیره محصول و ساخت مقاله"}
          </button>
        </div>
      </div>}
      {running && <p role="status" aria-live="polite" className="text-sm">{message || "در حال ساخت مقاله؛ نتیجه در این بخش نمایش داده می‌شود…"}</p>}
      {uncertain && <button type="button" className="admin-secondary" disabled={busy} onClick={() => { if (pending.current) { setBusy(true); onBusyChange(true); void send(pending.current); } }}>بررسی و ادامه درخواست</button>}
      {(error || generation?.error) && <p role="alert" className="text-sm text-destructive">{error || generation?.error}</p>}
    </section>
  );
}
