"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminProductListItem } from "@/types/admin";
import { formatToman } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function AdminProductList({ products }: { products: AdminProductListItem[] }) {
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
        const data = (await response.json().catch(() => ({}))) as { error?: string };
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
        هنوز محصولی ثبت نشده است.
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

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[840px] text-right text-sm">
          <thead className="border-b border-border bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-bold">محصول</th>
              <th className="px-4 py-3 font-bold">قیمت</th>
              <th className="px-4 py-3 font-bold">روش قیمت</th>
              <th className="px-4 py-3 font-bold">موجودی</th>
              <th className="px-4 py-3 font-bold">آخرین تغییر</th>
              <th className="px-4 py-3 font-bold">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <div className="font-bold text-foreground">{product.name}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {product.categoryName} · <span dir="ltr">{product.slug}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-black text-foreground">{formatToman(product.finalPrice)}</div>
                  {product.discountPercent > 0 ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {product.discountPercent}٪ تخفیف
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
                  {product.stock.toLocaleString("fa-IR")}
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
                      <Link href={`/admin/products/${product._id}`}>ویرایش</Link>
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
