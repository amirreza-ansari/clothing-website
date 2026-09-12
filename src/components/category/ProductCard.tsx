"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, Laptop, ShoppingCart, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import { formatNumber, formatToman } from "@/lib/format";
import { toCartProductInputFromProduct } from "@/lib/cart";
import { useCartStore } from "@/store/useCartStore";
import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  onFavoriteChange?: (productId: string, isFavorite: boolean) => void;
}

export default function ProductCard({
  product,
  onFavoriteChange,
}: ProductCardProps) {
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const hasDiscount = product.discountPercent > 0;
  const specBadges = [
    product.specs.cpu,
    `${formatNumber(product.specs.ram)}GB RAM`,
    product.specs.storage,
    product.specs.gpu,
  ].filter(Boolean);

  useEffect(() => {
    if (!added) return;

    const timer = window.setTimeout(() => setAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [added]);

  const handleAddToCart = () => {
    addItem(toCartProductInputFromProduct(product));
    setAdded(true);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-card">
      <div className="relative">
        {hasDiscount ? (
          <div className="absolute right-3 top-3 z-10">
            <Badge variant="accent" className="px-2.5 py-1 text-xs font-extrabold shadow-card">
              {formatNumber(product.discountPercent)}٪
            </Badge>
          </div>
        ) : null}

        <FavoriteButton
          productId={product._id}
          isFavorite={product.isFavorite}
          className="absolute left-3 top-3 z-10 bg-card/80 backdrop-blur-sm hover:bg-card hover:text-destructive"
          onFavoriteChange={onFavoriteChange}
        />

        <Link href={`/product/${product.slug}`} className="block">
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            {product.images?.[0] ? (
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Laptop className="size-16 text-muted-foreground/50" />
              </div>
            )}
          </div>
        </Link>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-muted-foreground" dir="ltr">
            {product.brand}
          </span>
          {product.badges[0] ? (
            <Badge variant="secondary" className="text-[10px]">
              {product.badges[0]}
            </Badge>
          ) : null}
        </div>

        <Link href={`/product/${product.slug}`} className="block">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-extrabold leading-6 text-foreground transition-colors group-hover:text-primary">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {specBadges.slice(0, 2).map((badge) => (
            <span
              key={badge}
              className="max-w-full truncate rounded-lg bg-muted px-2 py-1 text-[10px] font-semibold text-muted-foreground"
              dir="ltr"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 text-amber-400">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                className="size-3.5"
                fill={index < Math.round(product.rating) ? "currentColor" : "none"}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-muted-foreground">
            ({formatNumber(product.rating)})
          </span>
        </div>

        <div className="mt-3 border-t border-border pt-3">
          {hasDiscount ? (
            <div className="mb-1 text-xs text-muted-foreground line-through">
              {formatToman(product.price)}
            </div>
          ) : null}
          <div className="text-lg font-extrabold text-primary">
            {formatToman(product.finalPrice)}
          </div>
        </div>
      </div>

      <div className="border-t border-border p-2.5">
        <Button
          variant="accent"
          size="sm"
          className="w-full gap-2"
          onClick={handleAddToCart}
          aria-live="polite"
        >
          {added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
          {added ? "به سبد اضافه شد" : "افزودن به سبد خرید"}
        </Button>
      </div>
    </article>
  );
}
