/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
"use client";

import { Copy, ExternalLink, Package } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminProductListItem } from "@/types/admin";
import { formatToman } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function AdminProductList({
  products,
  startIndex,
}: {
  products: AdminProductListItem[];
  startIndex: number;
}) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function deleteProduct(id: string) {
    if (!window.confirm("این محصول حذف شود؟")) return;

    setDeletingId(id);
    setError(null);

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error ?? "حذف محصول ممکن نشد.");
        return;
      }

      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setDeletingId(null);
    }
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
        محصولی برای نمایش وجود ندارد.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 lg:hidden">
        {products.map((product, index) => (
          <article data-mentor-record={product._id} key={product._id} className="admin-panel">
            <p className="mb-3 text-xs font-bold text-muted-foreground">
              ردیف {(startIndex + index + 1).toLocaleString("fa-IR")}
            </p>
            <div className="flex items-start gap-3">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                {product.image ? (
                  <img
                    src={product.image}
                    alt=""
                    className="size-full object-contain"
                  />
                ) : (
                  <Package className="size-6 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-7">{product.name}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {product.categoryName}
                </p>
              </div>
            </div>
            <div className="my-4 flex flex-wrap justify-between gap-3 text-sm">
              <b>{formatToman(product.finalPrice)}</b>
              <span
                className={
                  product.stock - (product.reservedStock ?? 0) < 4
                    ? "text-orange-600"
                    : "text-muted-foreground"
                }
              >
                {Math.max(
                  0,
                  product.stock - (product.reservedStock ?? 0),
                ).toLocaleString("fa-IR")}{" "}
                عدد قابل فروش
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/products/${product._id}`}>
                  ویرایش محصول
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/products/new?duplicate=${product._id}`}>
                  <Copy className="size-4" aria-hidden="true" />
                  کپی محصول
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/product/${encodeURIComponent(product.slug)}`} target="_blank" rel="noopener noreferrer" title="مشاهده محصول در زبانه جدید">
                  <ExternalLink className="size-4" aria-hidden="true" />
                  مشاهده محصول
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => deleteProduct(product._id)}
                disabled={deletingId === product._id}
              >
                {deletingId === product._id ? "در حال حذف…" : "حذف"}
              </Button>
              <span className="mr-auto text-xs text-muted-foreground">
                {product.pricingMode === "dynamic" ? "قیمت پویا" : "قیمت ثابت"}
              </span>
            </div>
          </article>
        ))}
      </div>
      <div className="hidden lg:block overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[840px] text-right text-sm">
          <thead className="border-b border-border bg-muted/60 text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-bold">ردیف</th>
              <th className="px-4 py-3 font-bold">محصول</th>
              <th className="px-4 py-3 font-bold">قیمت</th>
              <th className="px-4 py-3 font-bold">روش قیمت</th>
              <th className="px-4 py-3 font-bold">موجودی</th>
              <th className="px-4 py-3 font-bold">آخرین تغییر</th>
              <th className="px-4 py-3 font-bold">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product, index) => (
              <tr data-mentor-record={product._id}
                key={product._id}
                className="border-b border-border last:border-0"
              >
                <td className="px-4 py-3 font-bold tabular-nums text-muted-foreground">
                  {(startIndex + index + 1).toLocaleString("fa-IR")}
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold text-foreground">
                    {product.name}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {product.categoryName} ·{" "}
                    <span dir="ltr">{product.slug}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-black text-foreground">
                    {formatToman(product.finalPrice)}
                  </div>
                  {product.discountPercent > 0 ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {product.discountPercent.toLocaleString("fa-IR")}٪ تخفیف
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  {product.pricingMode === "dynamic" ? (
                    <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                      پویا · {product.currency}
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
                      ثابت
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-bold">
                  {Math.max(
                    0,
                    product.stock - (product.reservedStock ?? 0),
                  ).toLocaleString("fa-IR")}
                  {(product.reservedStock ?? 0) > 0 && (
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {product.reservedStock?.toLocaleString("fa-IR")} رزرو شده
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat("fa-IR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(product.updatedAt))}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/products/${product._id}`}>
                        ویرایش
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/products/new?duplicate=${product._id}`}>
                        <Copy className="size-4" aria-hidden="true" />
                        کپی محصول
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/product/${encodeURIComponent(product.slug)}`} target="_blank" rel="noopener noreferrer" title="مشاهده محصول در زبانه جدید">
                        <ExternalLink className="size-4" aria-hidden="true" />
                        مشاهده محصول
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteProduct(product._id)}
                      disabled={deletingId === product._id}
                    >
                      {deletingId === product._id ? "در حال حذف..." : "حذف"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
