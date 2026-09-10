"use client";

import { Trash2 } from "lucide-react";
import CartItemCard from "./CartItemCard";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

export default function CartItemList() {
  const items = useCartStore((state) => state.items);
  const totalItemsCount = useCartStore((state) => state.totalItemsCount());
  const clearCart = useCartStore((state) => state.clearCart);

  return (
    <section aria-label="لیست کالاهای سبد خرید">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted-foreground">
          {formatNumber(totalItemsCount)} کالا در سبد خرید شما
        </p>

        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-destructive hover:bg-red-50 hover:text-destructive dark:hover:bg-red-500/10"
          onClick={clearCart}
        >
          <Trash2 className="size-4" />
          حذف همه
        </Button>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <CartItemCard key={item.productId} item={item} />
        ))}
      </div>
    </section>
  );
}
