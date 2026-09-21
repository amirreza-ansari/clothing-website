"use client";

import { usePathname, useRouter } from "next/navigation";
import { PackageSearch, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard";
import ProductGridSkeleton from "./ProductGridSkeleton";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useResource } from "@/hooks/use-resource";
import { isProductsResponse } from "@/lib/catalog/contracts";
import RequestError from "@/components/feedback/RequestError";

interface ProductResultsProps {
  categorySlug?: string;
  query: string;
}

export default function ProductResults({
  categorySlug,
  query,
}: ProductResultsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = new URLSearchParams(query);
  if (categorySlug) params.set("category", categorySlug);
  const { data, loading, error, retry } = useResource(`/api/products?${params}`, isProductsResponse);
  const products = data?.products ?? [];
  const totalCount = data?.totalCount ?? 0;
  const changePage = (page: number) => {
    const next = new URLSearchParams(query);
    next.set("page", String(page));
    router.push(`${pathname}?${next}`, { scroll: false });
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
          {loading ? "در حال بارگذاری..." : error ? "اطلاعات در دسترس نیست" : `${formatNumber(totalCount)} کالا`}
        </span>
      </div>

      {loading ? (
        <ProductGridSkeleton />
      ) : error ? (
        <RequestError message={error} onRetry={retry} />
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-muted">
            <PackageSearch className="size-8 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground">
            کالایی با این مشخصات یافت نشد
          </h2>
          <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">
            فیلترها را تغییر دهید یا همه فیلترها را پاک کنید تا محصولات بیشتری ببینید.
          </p>
          <Button
            variant="outline"
            className="mt-6 gap-2"
            onClick={resetFilters}
          >
            <RotateCcw className="size-4" />
            حذف همه فیلترها
          </Button>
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
          <Button variant="outline" disabled={data.currentPage <= 1} onClick={() => changePage(data.currentPage - 1)}>قبلی</Button>
          <span className="text-sm text-muted-foreground">صفحه {formatNumber(data.currentPage)} از {formatNumber(data.totalPages)}</span>
          <Button variant="outline" disabled={data.currentPage >= data.totalPages} onClick={() => changePage(data.currentPage + 1)}>بعدی</Button>
        </nav>
      )}
    </div>
  );
}
