"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, ShoppingCart, Laptop } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import { toCartProductInputFromProduct } from "@/lib/cart";
import { formatNumber, formatToman } from "@/lib/format";
import { useCartStore } from "@/store/useCartStore";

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
      gpu?: string;
      ram: number;
      storage: string;
      screenSize: number;
    };
    warranty: string;
    badges: string[];
    rating: number;
    isFavorite?: boolean;
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const hasDiscount = product.discountPercent > 0;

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
    <div className='group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:shadow-card'>
      {hasDiscount && (
        <div className='absolute right-3 top-3 z-10'>
          <Badge variant='accent' className='text-xs font-bold shadow-sm'>
            {formatNumber(product.discountPercent)}٪
          </Badge>
        </div>
      )}

      <FavoriteButton
        productId={product._id}
        isFavorite={product.isFavorite}
        className='absolute left-3 top-3 z-10 bg-card/80 backdrop-blur-sm hover:bg-card hover:text-destructive'
      />

      <a href={`/product/${product.slug}`} className='block'>
        <div className='relative aspect-[16/10] overflow-hidden bg-muted'>
          {/* ---> CHANGED SECTION: Render actual image if it exists <--- */}
          {product.images?.[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className='h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105'
              sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'
            />
          ) : (
            <div className='flex h-full items-center justify-center p-6'>
              <div className='text-center text-muted-foreground/50'>
                <Laptop className='mx-auto mb-2 size-8' />
                <div className='text-xs'>{product.brand}</div>
              </div>
            </div>
          )}
        </div>

        <div className='p-3.5'>
          <div className='mb-1.5 flex items-center gap-2'>
            <span className='text-xs font-medium text-muted-foreground'>
              {product.brand}
            </span>
            <div className='flex items-center gap-1'>
              {product.badges.slice(0, 1).map((badge, idx) => (
                <Badge key={idx} variant='secondary' className='text-[10px]'>
                  {badge}
                </Badge>
              ))}
            </div>
          </div>

          <h3 className='mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-6 text-foreground'>
            {product.name}
          </h3>

          <div className='mb-2 space-y-1 text-xs text-muted-foreground'>
            <div className='flex items-center justify-between'>
              <span>پردازنده:</span>
              <span className='truncate mr-2'>
                {product.specs.cpu.split(" ").slice(0, 3).join(" ")}
              </span>
            </div>
            <div className='flex items-center justify-between'>
              <span>رم:</span>
              <span>{formatNumber(product.specs.ram)} گیگابایت</span>
            </div>
          </div>

          <div className='mb-2 border-t border-border pt-2.5'>
            {hasDiscount && (
              <div className='mb-1 text-xs text-muted-foreground line-through'>
                {formatToman(product.price)}
              </div>
            )}
            <div className='text-lg font-extrabold text-foreground'>
              {formatToman(product.finalPrice)}
            </div>
          </div>
        </div>
      </a>

      <div className='border-t border-border p-2.5'>
        <Button
          size='sm'
          className='w-full gap-2'
          variant='default'
          onClick={handleAddToCart}
          aria-live='polite'
        >
          {added ? (
            <Check className='size-4' />
          ) : (
            <ShoppingCart className='size-4' />
          )}
          {added ? "به سبد اضافه شد" : "افزودن به سبد"}
        </Button>
      </div>
    </div>
  );
}
