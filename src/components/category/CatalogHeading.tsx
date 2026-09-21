import { SlidersHorizontal, ArrowDownLeft } from "lucide-react";

export default function CatalogHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="relative mb-4 mt-3 overflow-hidden rounded-2xl sm:mb-8 sm:mt-5 sm:rounded-3xl border border-primary/15 bg-card px-4 py-4 sm:px-9 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-24 size-72 rounded-full bg-primary/8 blur-3xl" />
      <div className="relative flex items-center justify-between gap-6">
        <div>
          <p className="mb-2 hidden sm:flex items-center gap-2 text-xs font-bold text-primary"><span className="size-1.5 rounded-full bg-accent" />دنیای تکنولوژی، انتخاب شما</p>
          <h1 className="text-xl font-black leading-relaxed tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-xs leading-6 sm:mt-3 sm:text-sm sm:leading-7 text-muted-foreground">{description || "مدل‌ها را بررسی کنید، مشخصات را مقایسه کنید و محصول مناسب خود را پیدا کنید."}</p>
          <div className="mt-5 hidden sm:flex items-center gap-2 text-xs text-muted-foreground"><SlidersHorizontal className="size-4" />انتخاب دقیق‌تر با فیلتر برند، قیمت و موجودی</div>
        </div>
        <div aria-hidden="true" className="hidden size-24 shrink-0 items-center justify-center rounded-3xl border border-primary/10 bg-primary/5 text-primary sm:flex"><ArrowDownLeft className="size-10" strokeWidth={1.25} /></div>
      </div>
    </div>
  );
}
