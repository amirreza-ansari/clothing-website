"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AddToCartButtonProps {
  className?: string;
  label?: string;
}

export default function AddToCartButton({
  className,
  label = "افزودن به سبد خرید",
}: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;

    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  return (
    <Button
      variant="accent"
      className={cn("w-full", className)}
      onClick={() => setAdded(true)}
      aria-live="polite"
    >
      {added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
      {added ? "به سبد اضافه شد" : label}
    </Button>
  );
}
