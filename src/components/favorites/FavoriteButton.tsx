"use client";

import { useState, useTransition } from "react";
import { Heart, LoaderCircle } from "lucide-react";
import { toggleFavorite } from "@/app/favorites/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  productId: string;
  isFavorite?: boolean;
  className?: string;
  showLabel?: boolean;
  onFavoriteChange?: (productId: string, isFavorite: boolean) => void;
}

export default function FavoriteButton({
  productId,
  isFavorite = false,
  className,
  showLabel = false,
  onFavoriteChange,
}: FavoriteButtonProps) {
  const [favorite, setFavorite] = useState(isFavorite);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleToggle = () => {
    if (pending) return;

    setError(null);
    startTransition(async () => {
      try {
        const result = await toggleFavorite(productId);
        if (result.error) { setError(result.error); return; }
        setFavorite(result.isFavorite);
        onFavoriteChange?.(productId, result.isFavorite);
      } catch {
        setError("به‌روزرسانی علاقه‌مندی‌ها انجام نشد. دوباره تلاش کنید.");
      }
    });
  };

  return (
    <>
    <Button
      type="button"
      variant={favorite ? "accent" : "outline"}
      size={showLabel ? "default" : "icon"}
      className={cn(
        !showLabel && "size-9 rounded-full",
        favorite && "text-accent-foreground",
        className,
      )}
      onClick={handleToggle}
      disabled={pending}
      aria-label={
        favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
      }
      aria-pressed={favorite}
      title={
        favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
      }
    >
      {pending ? <LoaderCircle className="size-4 motion-safe:animate-spin" /> : <Heart
        className="size-4"
        fill={favorite ? "currentColor" : "none"}
      />}
      {showLabel ? (
        <span>
          {favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
        </span>
      ) : null}
    </Button>
    {error && <div role="alert" className="fixed bottom-6 inset-x-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-card p-4 text-sm text-foreground shadow-lg"><span>{error}</span><button type="button" onClick={() => setError(null)} className="shrink-0 font-bold text-primary">بستن</button></div>}
    </>
  );
}
