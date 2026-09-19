"use client";
import { useEffect, useRef, useState } from "react";
import { Pipette, Plus, X } from "lucide-react";
import { imagePixel, pixelHex } from "@/lib/color-sampling";

export default function ProductColorPicker({ images, colors, onChange }: { images: string[]; colors: string[]; onChange: (colors: string[]) => void }) {
  const [selected, setSelected] = useState("");
  const source = images.includes(selected) ? selected : images[0] ?? "";
  const [color, setColor] = useState("#0066FF");
  const [status, setStatus] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursor = useRef({ x: 0, y: 0 });
  const ready = useRef(false);
  useEffect(() => {
    ready.current = false;
    let cancelled = false;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    context?.clearRect(0, 0, canvas!.width, canvas!.height);
    if (!source || !canvas || !context) return;
    const picture = new Image();
    picture.crossOrigin = "anonymous";
    let fallback = false;
    const fail = () => {
      if (cancelled) return;
      if (!fallback && /^https?:/.test(source)) {
        fallback = true;
        picture.src = `/api/admin/product-images/sample?url=${encodeURIComponent(source)}`;
      } else setStatus("خواندن رنگ تصویر ممکن نشد. تصویر را دوباره بارگذاری کنید یا رنگ را دستی انتخاب کنید.");
    };
    picture.onerror = fail;
    picture.onload = () => {
      if (cancelled) return;
      try {
        const scale = Math.min(1, 1600 / Math.max(picture.naturalWidth, picture.naturalHeight));
        canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
        context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        context.getImageData(0, 0, 1, 1);
        ready.current = true;
        cursor.current = { x: Math.floor(canvas.width / 2), y: Math.floor(canvas.height / 2) };
        setStatus("روی قسمت دلخواه تصویر بزنید، سپس رنگ را اضافه کنید.");
      } catch { fail(); }
    };
    picture.src = source;
    return () => { cancelled = true; picture.onload = null; picture.onerror = null; };
  }, [source]);
  function sample(x: number, y: number) {
    if (!ready.current) return;
    try {
      const pixel = canvasRef.current!.getContext("2d")!.getImageData(x, y, 1, 1).data;
      if (pixel[3] === 0) { setStatus("این بخش شفاف است؛ روی خود محصول بزنید."); return; }
      setColor(pixelHex(pixel));
      setStatus("رنگ انتخاب شد. برای افزودن به محصول، دکمه افزودن رنگ را بزنید.");
    } catch { setStatus("انتخاب رنگ ممکن نشد؛ از انتخاب‌گر دستی استفاده کنید."); }
  }
  function addColor() {
    if (!colors.some((c) => c.toLowerCase() === color.toLowerCase())) onChange([...colors, color]);
    setStatus("رنگ به محصول اضافه شد.");
  }
  return <div className="space-y-4">
    <div className="flex items-center gap-2 text-sm font-bold"><Pipette className="size-4 text-primary" />انتخاب رنگ از تصویر محصول</div>
    {images.length ? <>
      <select aria-label="تصویر برای انتخاب رنگ" value={source} onChange={(e) => setSelected(e.target.value)} className="w-full rounded-xl border border-input bg-card px-3 py-2.5">{images.map((url, i) => <option key={`${url}-${i}`} value={url}>تصویر {(i + 1).toLocaleString("fa-IR")}{i === 0 ? " (تصویر اصلی)" : ""}</option>)}</select>
      <div className="flex min-h-32 justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-white p-3">
        <canvas ref={canvasRef} width={400} height={240} tabIndex={0} role="img" aria-label="تصویر محصول برای نمونه‌برداری رنگ" aria-describedby="color-picker-help" className="h-auto max-h-96 max-w-full cursor-crosshair object-contain focus-visible:outline-2 focus-visible:outline-primary"
          style={{ width: "auto" }}
          onClick={(e) => { const rect = e.currentTarget.getBoundingClientRect(); const x = imagePixel(e.clientX - rect.left, rect.width, e.currentTarget.width); const y = imagePixel(e.clientY - rect.top, rect.height, e.currentTarget.height); cursor.current = { x, y }; sample(x, y); }}
          onKeyDown={(e) => {
            if (!ready.current) return;
            const c = canvasRef.current!;
            const step = e.shiftKey ? 10 : 1;
            const { x, y } = cursor.current;
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " "].includes(e.key)) {
              e.preventDefault();
              cursor.current = { x: Math.max(0, Math.min(c.width - 1, x + (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0))), y: Math.max(0, Math.min(c.height - 1, y + (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0))) };
              sample(cursor.current.x, cursor.current.y);
            }
          }} />
      </div>
      <p id="color-picker-help" className="text-xs leading-6 text-muted-foreground">روی تصویر کلیک یا لمس کنید. با صفحه‌کلید: کلیدهای جهت‌نما نقطهٔ انتخاب را جابه‌جا می‌کنند؛ نگه داشتن شیفت حرکت را سریع‌تر می‌کند.</p>
    </> : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">ابتدا یک تصویر محصول بارگذاری کنید تا رنگ آن را انتخاب کنید.</p>}
    <div className="flex flex-wrap items-center gap-3">
      <div className="w-16 shrink-0"><input type="color" aria-label="انتخاب دستی رنگ" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="h-11 cursor-pointer rounded-lg border border-input bg-card p-1" /></div>
      <code dir="ltr" className="text-sm">{color}</code>
      <button type="button" onClick={addColor} className="admin-secondary"><Plus className="size-4" />افزودن رنگ</button>
    </div>
    <p role="status" className="text-xs text-muted-foreground">{status}</p>
    <div className="flex flex-wrap gap-2">{colors.map((item, i) => <span key={`${item}-${i}`} className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pe-1 ps-2"><span className="size-5 rounded-full border border-border" style={{ backgroundColor: item }} /><span dir="auto" className="text-xs">{item}</span><button type="button" aria-label={`حذف رنگ ${item}`} onClick={() => onChange(colors.filter((_, index) => index !== i))} className="rounded-full p-2 text-muted-foreground hover:text-destructive"><X className="size-3" /></button></span>)}</div>
  </div>;
}
