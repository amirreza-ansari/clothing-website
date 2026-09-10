"use client";

import { Heart, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatToman, formatNumber } from "@/lib/format";

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    slug: string;
    brand: string;
    price: number;
    discountPercent: number;
    finalPrice: number;
    stock: number;
    images: string[];
    specs: {
      cpu: string;
      ram: number;
      storage: string;
      screenSize: number;
    };
    warranty: string;
    badges: string[];
    rating: number;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  const hasDiscount = product.discountPercent > 0;

  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:shadow-card">
      {hasDiscount && (
        <div className="absolute right-3 top-3 z-10">
          <Badge variant="accent" className="text-xs font-bold">
            {formatNumber(product.discountPercent)}٪
          </Badge>
        </div>
      )}

      <button className="absolute left-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-card/80 text-muted-foreground backdrop-blur-sm transition-colors hover:bg-card hover:text-destructive">
        <Heart className="size-5" />
      </button>

      <a href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-muted">
          <div className="flex h-full items-center justify-center p-6">
            <div className="text-center text-muted-foreground">
              <div className="text-sm">تصویر محصول</div>
              <div className="mt-2 text-xs">{product.brand}</div>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">{product.brand}</span>
            <div className="flex items-center gap-1">
              {product.badges.slice(0, 1).map((badge, idx) => (
                <Badge key={idx} variant="secondary" className="text-[10px]">
                  {badge}
                </Badge>
              ))}
            </div>
          </div>

          <h3 className="mb-3 line-clamp-2 min-h-[3rem] text-sm font-bold leading-relaxed text-foreground">
            {product.name}
          </h3>

          <div className="mb-3 space-y-1 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>پردازنده:</span>
              <span className="truncate mr-2">{product.specs.cpu.split(" ").slice(0, 3).join(" ")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>رم:</span>
              <span>{formatNumber(product.specs.ram)} گیگابایت</span>
            </div>
            <div className="flex items-center justify-between">
              <span>صفحه:</span>
              <span>{formatNumber(product.specs.screenSize)} اینچ</span>
            </div>
          </div>

          <div className="mb-3 border-t border-border pt-3">
            {hasDiscount && (
              <div className="mb-1 text-xs text-muted-foreground line-through">
                {formatToman(product.price)}
              </div>
            )}
            <div className="text-lg font-extrabold text-foreground">
              {formatToman(product.finalPrice)}
            </div>
          </div>
        </div>
      </a>

      <div className="border-t border-border p-3">
        <Button size="sm" className="w-full gap-2" variant="default">
          <ShoppingCart className="size-4" />
          افزودن به سبد
        </Button>
      </div>
    </div>
  );
}
