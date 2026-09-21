"use client";

import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber, formatToman } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

export default function CartMobileCheckoutBar() {
  const totalItemsCount = useCartStore((state) => state.totalItemsCount());
  const finalPrice = useCartStore((state) => state.finalPrice());

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold text-muted-foreground">
            مبلغ قابل پرداخت ({formatNumber(totalItemsCount)} کالا)
          </div>
          <div className="mt-1 text-lg font-black leading-none text-primary">
            {formatToman(finalPrice)}
          </div>
        </div>

        <Button asChild className="h-11 max-w-52">
          <Link href="/checkout/shipping">
            <LockKeyhole className="size-4" />
            تکمیل خرید
          </Link>
        </Button>
      </div>
    </div>
  );
}
