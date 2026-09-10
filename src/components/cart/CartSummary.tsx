"use client";

import Link from "next/link";
import {
  BadgePercent,
  LockKeyhole,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatNumber, formatToman } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

export default function CartSummary() {
  const totalItemsCount = useCartStore((state) => state.totalItemsCount());
  const subtotalPrice = useCartStore((state) => state.subtotalPrice());
  const totalDiscount = useCartStore((state) => state.totalDiscount());
  const finalPrice = useCartStore((state) => state.finalPrice());

  return (
    <aside className="rounded-2xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-40">
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <ShoppingCart className="size-5 text-primary" />
        <h2 className="text-lg font-black text-foreground">خلاصه سفارش</h2>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">تعداد کالاها</dt>
          <dd className="font-bold text-foreground">
            {formatNumber(totalItemsCount)} کالا
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">جمع کل کالاها</dt>
          <dd className="font-bold text-foreground">
            {formatToman(subtotalPrice)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Truck className="size-4 text-primary" />
            هزینه ارسال
          </dt>
          <dd className="font-black text-emerald-600 dark:text-emerald-400">
            رایگان
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <BadgePercent className="size-4 text-accent" />
            تخفیف‌ها
          </dt>
          <dd className="font-black text-accent">
            -{formatToman(totalDiscount)}
          </dd>
        </div>
      </dl>

      <Separator className="my-4" />

      <div className="rounded-xl bg-primary/10 p-3">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-bold text-muted-foreground">
            مبلغ قابل پرداخت
          </span>
          <span className="text-xl font-black leading-none text-primary">
            {formatToman(finalPrice)}
          </span>
        </div>
      </div>

      <Button asChild className="mt-4 h-12 w-full text-base">
        <Link href="/checkout/shipping">
          <LockKeyhole className="size-4" />
          تکمیل خرید
        </Link>
      </Button>

      <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] font-semibold leading-5 text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-primary" />
        پرداخت امن و مطمئن با درگاه‌های معتبر بانکی
      </div>
    </aside>
  );
}
