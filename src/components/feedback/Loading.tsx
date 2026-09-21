import { Laptop } from "lucide-react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-xl bg-muted", className)} />;
}

export function LoadingStatus({ label = "در حال بارگذاری محصولات" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-3 text-sm font-medium text-muted-foreground">
      <span aria-hidden="true" className="relative flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <span className="loading-orbit absolute inset-0 rounded-xl border-2 border-primary/15 border-t-primary" />
        <Laptop className="size-5" />
      </span>
      <span>{label}<span aria-hidden="true" className="loading-dots"> …</span></span>
    </div>
  );
}

export function ProductSkeletons({ count = 8, carousel = false, className }: { count?: number; carousel?: boolean; className?: string }) {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری محصولات">
      <LoadingStatus />
      <div aria-hidden="true" className={cn(carousel ? "flex gap-3 overflow-hidden pb-4 sm:gap-4" : "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3", className)}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className={cn("overflow-hidden rounded-2xl border border-border bg-card shadow-card", carousel && "w-[clamp(148px,43vw,180px)] shrink-0 sm:w-60")}>
            <Skeleton className="m-2 mb-0 aspect-[16/11] rounded-xl sm:aspect-[16/9]" />
            <div className="space-y-2 p-2.5 sm:p-4">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" />
              <div className="flex gap-2"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-5 w-1/3" /></div>
              <Skeleton className="mt-3 h-5 w-1/2" />
            </div>
            <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3"><Skeleton className="h-11 w-full sm:h-10" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageLoading({ variant = "page" }: { variant?: "page" | "catalog" | "product" }) {
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl space-y-8 px-4 py-8" aria-busy="true">
      <LoadingStatus label={variant === "product" ? "در حال آماده‌سازی جزئیات محصول" : "در حال آماده‌سازی صفحه"} />
      <Skeleton className="h-4 w-48" />
      {variant === "catalog" ? <ProductSkeletons /> : (
        <div aria-hidden="true" className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Skeleton className={variant === "product" ? "aspect-[4/3]" : "h-80"} />
          <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
            <Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" /><Skeleton className="h-24 w-full" /><Skeleton className="h-12 w-full" />
          </div>
        </div>
      )}
    </main>
  );
}
