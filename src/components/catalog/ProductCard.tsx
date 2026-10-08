"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProductImage from "@/components/catalog/ProductImage";
import { Check, ShoppingCart, Star, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import { formatNumber, formatToman } from "@/lib/format";
import { toCartProductInputFromProduct } from "@/lib/cart";
import { useCartStore } from "@/store/useCartStore";
import type { Product } from "@/types/product";
import { getProductSpecBadges } from "@/lib/product-specs";
import { productPath } from "@/lib/urls";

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
  const hasDiscount = product.discountPercent > 0 && product.finalPrice < product.price;
  const specBadges = getProductSpecBadges(product.specs);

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
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 sm:rounded-2xl bg-card shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 motion-safe:hover:-translate-y-1">
      <div className="relative">
        {hasDiscount ? (
          <div className="absolute right-2 top-2 z-10">
            <Badge variant="accent" className="px-2 py-0.5 text-[10px] font-extrabold shadow-card sm:text-xs">
              {formatNumber(product.discountPercent)}٪
            </Badge>
          </div>
        ) : null}

        <FavoriteButton
          productId={product._id}
          isFavorite={product.isFavorite}
          className="absolute left-1 top-1 z-10 bg-card/80 backdrop-blur-sm hover:bg-card hover:text-destructive sm:left-2 sm:top-2"
          onFavoriteChange={onFavoriteChange}
        />

        <Link href={productPath(product.slug)} className="block">
          <div className="relative m-2 mb-0 aspect-[16/11] overflow-hidden rounded-xl bg-white sm:aspect-[16/9]">
            <ProductImage src={product.images[0]} alt={product.name} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 30vw" />
          </div>
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-2.5 pt-2 pb-2 sm:px-4 sm:pt-3">
        <div className="mb-1 flex min-h-5 items-center justify-between gap-2">
          <span className="truncate text-[10px] font-bold text-muted-foreground sm:text-xs" dir="ltr">
            {product.brand}
          </span>
          {product.badges[0] ? (
            <Badge variant="secondary" className="hidden max-w-[65%] truncate px-2 py-0.5 text-[10px] sm:inline-flex">
              {product.badges[0]}
            </Badge>
          ) : null}
        </div>

        <Link href={productPath(product.slug)} className="block">
          <h3 className="line-clamp-2 min-h-10 text-xs font-bold leading-5 text-foreground transition-colors group-hover:text-primary sm:text-sm sm:leading-5">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex gap-1 overflow-hidden">
          {specBadges.slice(0, 2).map((badge) => (
            <span
              key={badge}
              className="min-w-0 truncate rounded-md bg-muted px-1.5 py-1 text-[9px] font-medium text-muted-foreground sm:text-[10px]"
              dir="ltr"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
          <span className={product.stock > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}>
            {product.stock > 0 ? "موجود" : "ناموجود"}
          </span>
          {product.rating > 0 && <span className="flex shrink-0 items-center gap-1 font-bold"><Star className="size-3 fill-amber-400 text-amber-400" />{formatNumber(product.rating)}</span>}
        </div>
        {product.warranty && <p className="mt-1.5 hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex"><ShieldCheck className="size-3.5 shrink-0" /><span className="truncate">{product.warranty}</span></p>}

        <div className="mt-auto pt-2.5">
          <div className="border-t border-border/70 pt-2 text-left">
            <div className="min-h-4 text-[10px] text-muted-foreground sm:text-xs">
              {hasDiscount && <span className="line-through">{formatToman(product.price)}</span>}
            </div>
            <div className="flex flex-wrap items-baseline justify-end gap-1">
              <span className="text-sm font-black tracking-tight text-foreground sm:text-lg">{formatNumber(product.finalPrice)}</span>{" "}
              <span className="text-[10px] text-muted-foreground sm:text-xs">تومان</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
        <Button
          variant="accent"
          size="sm"
          className="h-11 w-full gap-1 px-1.5 text-[11px] sm:h-10 sm:gap-2 sm:px-3 sm:text-xs"
          onClick={handleAddToCart}
          disabled={product.stock <= 0}
          aria-live="polite"
          aria-label={product.stock <= 0 ? "ناموجود" : added ? "به سبد اضافه شد" : "افزودن به سبد خرید"}
        >
          {added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
          <span className="sm:hidden">{product.stock <= 0 ? "ناموجود" : added ? "اضافه شد" : "افزودن به سبد"}</span>
          <span className="hidden sm:inline">{product.stock <= 0 ? "ناموجود" : added ? "به سبد اضافه شد" : "افزودن به سبد خرید"}</span>
        </Button>
      </div>
    </article>
  );
}
