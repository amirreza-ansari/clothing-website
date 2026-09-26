"use client";

import { usePathname, useRouter } from "next/navigation";
import { PackageSearch, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard";

import { FILTER_PARAM_KEYS } from "./filters/use-filter-params";
import { PROPERTY_PREFIX } from "@/lib/catalog/filter-config";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import Link from "next/link";
import type { ProductsResponse } from "@/lib/catalog/contracts";


interface ProductResultsProps {
  data: ProductsResponse;
  query: string;
}

export default function ProductResults({
  data,
  query,
}: ProductResultsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = new URLSearchParams(query);
  const products = data.products;
  const totalCount = data.totalCount;
  const narrowed = [...params.keys()].some((key) => key === "q" || key.startsWith(PROPERTY_PREFIX) || (FILTER_PARAM_KEYS as readonly string[]).includes(key));
  const pageHref = (page: number) => {
    const next = new URLSearchParams(query);
    if (page === 1) next.delete("page"); else next.set("page", String(page));
    return `${pathname}${next.size ? `?${next}` : ""}`;
  };

  const resetFilters = () => {
    const next = new URLSearchParams();
    for (const key of ["section", "q", "category"]) {
      const value = new URLSearchParams(query).get(key);
      if (value) next.set(key, value);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 px-1 py-2">
        <span className="text-sm font-extrabold text-foreground">{params.get("q") ? "نتایج جستجو" : "محصولات"}</span>
        <span className="text-xs font-bold text-muted-foreground">
          {`${formatNumber(totalCount)} کالا`}
        </span>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-muted">
            <PackageSearch className="size-8 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground">
            {narrowed ? "کالایی با این مشخصات یافت نشد" : "هنوز محصولی در این بخش ثبت نشده است"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">
            {narrowed ? "فیلترها را تغییر دهید یا همه فیلترها را پاک کنید تا محصولات بیشتری ببینید." : "برای مشاهده کالاهای دیگر، به فهرست محصولات فروشگاه بروید."}
          </p>
          {narrowed ? <Button
            variant="outline"
            className="mt-6 gap-2"
            onClick={resetFilters}
          >
            <RotateCcw className="size-4" />
            حذف همه فیلترها
          </Button> : <Button asChild variant="outline" className="mt-6"><Link href="/products">مشاهده همه محصولات</Link></Button>}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
      {data && data.totalPages > 1 && (
        <nav aria-label="صفحه‌بندی محصولات" className="flex items-center justify-center gap-4 py-4">
          {data.currentPage > 1 ? <Button variant="outline" asChild><Link href={pageHref(data.currentPage - 1)} scroll={false}>قبلی</Link></Button> : <Button variant="outline" disabled>قبلی</Button>}
          <span className="text-sm text-muted-foreground">صفحه {formatNumber(data.currentPage)} از {formatNumber(data.totalPages)}</span>
          {data.currentPage < data.totalPages ? <Button variant="outline" asChild><Link href={pageHref(data.currentPage + 1)} scroll={false}>بعدی</Link></Button> : <Button variant="outline" disabled>بعدی</Button>}
        </nav>
      )}
    </div>
  );
}
