import Link from "next/link";
import { ExternalLink, Package, ShieldCheck } from "lucide-react";
import ProductImage from "@/components/catalog/ProductImage";
import { formatNumber, formatToman } from "@/lib/format";
import type { OrderItem } from "@/types/order";

export type AdminOrderItem = OrderItem & { image?: string; href?: string };

export default function OrderItems({ items }: { items: AdminOrderItem[] }) {
  return (
    <section aria-label="کالاهای سفارش">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Package aria-hidden="true" className="size-4 text-primary" />
          کالاهای سفارش
        </h3>
        <span className="text-xs text-muted-foreground">
          {formatNumber(items.length)} نوع کالا · {formatNumber(items.reduce((sum, item) => sum + item.qty, 0))} عدد
        </span>
      </div>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={`${item.productId}-${index}`} className="rounded-2xl border border-border bg-background p-3 sm:p-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-white sm:size-24">
                <ProductImage src={item.image} alt={item.name} sizes="(max-width: 640px) 80px, 96px" compact />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold leading-7 [overflow-wrap:anywhere]">
                  {item.href ? (
                    <Link href={item.href} target="_blank" rel="noopener noreferrer" prefetch={false} className="rounded-sm transition-colors hover:text-primary">
                      <bdi>{item.name}</bdi>
                      <span className="sr-only"> (در زبانه جدید)</span>
                    </Link>
                  ) : <bdi>{item.name}</bdi>}
                </h4>
                <span className="mt-2 inline-flex rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                  {formatNumber(item.qty)} عدد
                </span>
                {item.warranty && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs leading-6 text-muted-foreground">
                    <ShieldCheck aria-hidden="true" className="mt-1 size-3.5 shrink-0" />
                    {item.warranty}
                  </p>
                )}
              </div>
            </div>
            <dl className="mt-4 grid gap-3 rounded-xl bg-muted/60 p-3 min-[400px]:grid-cols-2">
              <div>
                <dt className="text-[11px] text-muted-foreground">قیمت واحد هنگام خرید</dt>
                <dd className="mt-1 text-xs font-medium leading-6">{formatToman(item.price)}</dd>
              </div>
              <div className="min-[400px]:text-left">
                <dt className="text-[11px] text-muted-foreground">جمع این کالا</dt>
                <dd className="mt-1 text-sm font-extrabold leading-6">{formatToman(item.price * item.qty)}</dd>
              </div>
            </dl>
            <div className="mt-2 flex justify-end">
              {item.href ? (
                <Link href={item.href} target="_blank" rel="noopener noreferrer" prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-bold text-primary transition-colors hover:bg-primary/5">
                  مشاهده محصول
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">: {item.name} (در زبانه جدید)</span>
                </Link>
              ) : (
                <p className="py-3 text-xs text-muted-foreground">صفحه محصول دیگر در دسترس نیست</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
