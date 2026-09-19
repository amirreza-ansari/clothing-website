import { SlidersHorizontal, ArrowDownLeft } from "lucide-react";

export default function CatalogHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="relative mb-8 mt-5 overflow-hidden rounded-3xl border border-primary/15 bg-card px-6 py-8 sm:px-9 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-24 size-72 rounded-full bg-primary/8 blur-3xl" />
      <div className="relative flex items-center justify-between gap-6">
        <div>
          <p className="mb-3 flex items-center gap-2 text-xs font-bold text-primary"><span className="size-1.5 rounded-full bg-accent" />دنیای تکنولوژی، انتخاب شما</p>
          <h1 className="text-2xl font-black leading-relaxed tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">{description || "مدل‌ها را بررسی کنید، مشخصات را مقایسه کنید و محصول مناسب خود را پیدا کنید."}</p>
          <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><SlidersHorizontal className="size-4" />انتخاب دقیق‌تر با فیلتر برند، قیمت و موجودی</div>
        </div>
        <div aria-hidden="true" className="hidden size-24 shrink-0 items-center justify-center rounded-3xl border border-primary/10 bg-primary/5 text-primary sm:flex"><ArrowDownLeft className="size-10" strokeWidth={1.25} /></div>
      </div>
    </div>
  );
}
