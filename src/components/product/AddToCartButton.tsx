"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toCartProductInput } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import type { ProductDetail } from "@/types/product-detail";

interface AddToCartButtonProps {
  className?: string;
  label?: string;
  product?: ProductDetail;
  quantity?: number;
}

export default function AddToCartButton({
  className,
  label = "افزودن به سبد خرید",
  product,
  quantity = 1,
}: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    if (!added) return;

    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  return (
    <Button
      variant="accent"
      className={cn("w-full", className)}
      onClick={() => {
        if (product) {
          addItem(toCartProductInput(product), quantity);
        }
        setAdded(true);
      }}
      disabled={!product || product.stock <= 0}
      aria-live="polite"
    >
      {added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
      {!product || product.stock <= 0 ? "ناموجود" : added ? "به سبد اضافه شد" : label}
    </Button>
  );
}
