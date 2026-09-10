"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PackageSearch, RotateCcw } from "lucide-react";
import ProductCard from "./ProductCard";
import ProductGridSkeleton from "./ProductGridSkeleton";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/types/product";

interface ProductsResponse {
  products: Product[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

interface ProductResultsProps {
  categorySlug: string;
  query: string;
}

export default function ProductResults({
  categorySlug,
  query,
}: ProductResultsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(query);
    params.set("category", categorySlug);

    fetch(`/api/products?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load products");
        }
        return response.json() as Promise<ProductsResponse>;
      })
      .then((data) => {
        setProducts(data.products);
        setTotalCount(data.totalCount);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Failed to load products:", error);
        setProducts([]);
        setTotalCount(0);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [categorySlug, query]);

  const resetFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-card">
        <span className="text-sm font-extrabold text-foreground">محصولات</span>
        <span className="text-xs font-bold text-muted-foreground">
          {loading ? "در حال بارگذاری..." : `${formatNumber(totalCount)} کالا`}
        </span>
      </div>

      {loading ? (
        <ProductGridSkeleton />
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
