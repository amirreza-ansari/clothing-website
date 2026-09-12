"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import ProductCard from "@/components/category/ProductCard";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/types/product";

interface FavoritesClientProps {
  products: Product[];
}

export default function FavoritesClient({
  products,
}: FavoritesClientProps) {
  const [items, setItems] = useState(products);

  const handleFavoriteChange = (productId: string, isFavorite: boolean) => {
    if (!isFavorite) {
      setItems((currentItems) =>
        currentItems.filter((product) => product._id !== productId),
      );
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-border bg-card px-6 py-20 text-center shadow-card">
        <div className="mb-5 flex size-20 items-center justify-center rounded-3xl bg-muted text-primary">
          <Heart className="size-10" />
        </div>
        <h1 className="text-xl font-black text-foreground sm:text-2xl">
          علاقه‌مندی‌های شما خالی است
        </h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">
          محصولاتی که دوست دارید را با قلب نشان کنید تا همین‌جا ذخیره شوند.
        </p>
        <Button asChild variant="accent" className="mt-7 h-12">
          <Link href="/">مشاهده محصولات</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-card">
        <div>
          <h1 className="text-xl font-black text-foreground sm:text-2xl">
            علاقه‌مندی‌های من
          </h1>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            محصولاتی که نشان کرده‌اید
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary">
          {formatNumber(items.length)} کالا
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((product) => (
          <ProductCard
            key={product._id}
            product={product}
            onFavoriteChange={handleFavoriteChange}
          />
        ))}
      </div>
    </div>
  );
}
