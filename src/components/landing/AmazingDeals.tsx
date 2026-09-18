"use client";

import { ChevronLeft, Flame } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import { useResource } from "@/hooks/use-resource";
import { isProductList } from "@/lib/catalog/contracts";
import RequestError from "@/components/feedback/RequestError";
import { ProductSkeletons } from "@/components/feedback/Loading";
import Link from "next/link";

export default function AmazingDeals({ title = "پیشنهادهای شگفت‌انگیز", limit = 4 }: { title?: string; limit?: number }) {
  const { data, loading, error, retry } = useResource(`/api/products/featured?section=deals&limit=${limit}`, isProductList);
  const products = data ?? [];
  return (
    <section className="my-12 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d1b3d] to-[#0d1117] p-6 sm:p-8">
      <div className="mb-8 flex flex-col items-center justify-between gap-6 lg:flex-row">
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-accent">
            <Flame className="size-8 text-accent-foreground" />
          </div>
          <div className="text-white">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
            <p className="text-sm text-white/70">محصولات منتخب با تخفیف ویژه</p>
          </div>
        </div>

        <Link
          href="/deals"
          className="hidden items-center gap-2 text-sm font-medium text-white hover:underline lg:flex"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </Link>
      </div>

      {loading ? <div className="[&_[role=status]]:text-white/80"><ProductSkeletons count={4} className="sm:grid-cols-2 lg:grid-cols-4" /></div> : error ? (
        <RequestError message={error} onRetry={retry} />
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-white/80">در حال حاضر پیشنهاد ویژه‌ای موجود نیست.</p>
      ) : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>}

      <div className="mt-6 text-center lg:hidden">
        <Link
          href="/deals"
          className="inline-flex items-center gap-2 text-sm font-medium text-white hover:underline"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </Link>
      </div>
    </section>
  );
}
