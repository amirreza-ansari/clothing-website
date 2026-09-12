"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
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
  const [pending, startTransition] = useTransition();

  const handleToggle = () => {
    if (pending) return;

    startTransition(() => {
      toggleFavorite(productId)
        .then((result) => {
          if (result.error) return;

          setFavorite(result.isFavorite);
          onFavoriteChange?.(productId, result.isFavorite);
        })
        .catch(() => {});
    });
  };

  return (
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
      <Heart
        className="size-4"
        fill={favorite ? "currentColor" : "none"}
      />
      {showLabel ? (
        <span>
          {favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
        </span>
      ) : null}
    </Button>
  );
}
