"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Gamepad2,
  Gift,
  HardDrive,
  Laptop,
  MemoryStick,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatNumber, formatToman } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import type { CartItem } from "@/types/cart";

interface CartItemCardProps {
  item: CartItem;
}

export default function CartItemCard({ item }: CartItemCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const toggleGiftWrap = useCartStore((state) => state.toggleGiftWrap);

  const hasDiscount =
    item.discountPercent > 0 && item.finalPrice < item.originalPrice;
  const isMinQuantity = item.quantity <= 1;
  const isMaxQuantity = item.stock > 0 && item.quantity >= item.stock;

  const specBadges = [
    { label: "پردازنده", value: item.specs.cpu, icon: Cpu },
    { label: "رم", value: item.specs.ram, icon: MemoryStick },
    { label: "حافظه ذخیره‌سازی", value: item.specs.storage, icon: HardDrive },
    { label: "کارت گرافیک", value: item.specs.gpu, icon: Gamepad2 },
  ].filter((spec) => spec.value);

  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-black leading-7 text-foreground sm:text-base">
            {item.name}
          </h3>
          <p
            className="mt-1 text-[11px] font-semibold leading-5 text-muted-foreground sm:text-xs"
            dir="ltr"
          >
            {item.englishName}
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive dark:hover:bg-red-500/10"
          onClick={() => removeItem(item.productId)}
          aria-label="حذف کالا"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row">
        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-32 sm:w-44">
          {item.image && !imageFailed ? (
            <img
              src={item.image}
              alt={item.name}
              className="h-full w-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground/60">
              <Laptop className="size-14" />
            </div>
          )}
        </div>

        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
          {specBadges.map((spec) => (
            <div
              key={spec.label}
              className="flex min-w-0 items-center gap-2 rounded-xl bg-muted px-3 py-2.5"
            >
              <spec.icon className="size-4 shrink-0 text-primary" />
              <span className="shrink-0 text-[11px] font-bold text-muted-foreground">
                {spec.label}:
              </span>
              <span
                className="truncate text-xs font-extrabold text-foreground"
                dir="ltr"
              >
                {spec.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-500/20 dark:bg-sky-500/10">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <Gift className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900 dark:text-sky-200">
              <CheckCircle2 className="size-3.5" />
              امکان افزودن بسته‌بندی هدیه
            </div>
            <p className="mt-1 text-[11px] leading-5 text-sky-700 dark:text-sky-300">
              کادوی انتخابی شما، با بسته‌بندی شیک و اختصاصی لامرد لپ‌تاپ.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={item.giftWrap}
            aria-label="بسته‌بندی هدیه"
            onClick={() => toggleGiftWrap(item.productId)}
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors",
              item.giftWrap ? "bg-primary" : "bg-border",
            )}
          >
            <span
              className={cn(
                "absolute top-1 start-1 size-4 rounded-full bg-white shadow-sm transition-transform",
                item.giftWrap && "-translate-x-5",
              )}
            />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex w-fit items-center rounded-xl border border-border bg-card p-1"
          aria-label="تعداد کالا"
        >
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
            disabled={isMinQuantity}
            aria-label="کاهش تعداد"
          >
            <Minus className="size-4" />
          </Button>

          <span className="w-8 text-center text-sm font-black tabular-nums text-foreground">
            {formatNumber(item.quantity)}
          </span>

          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
            disabled={isMaxQuantity}
            aria-label="افزایش تعداد"
          >
            <Plus className="size-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {hasDiscount ? (
            <span className="text-xs text-muted-foreground line-through">
              {formatToman(item.originalPrice)}
            </span>
          ) : null}

          {hasDiscount ? (
            <Badge
              variant="accent"
              className="px-2 py-0.5 text-[11px] font-extrabold"
            >
              {formatNumber(item.discountPercent)}٪ تخفیف
            </Badge>
          ) : null}

          <span className="text-lg font-black leading-none text-primary sm:text-xl">
            {formatToman(item.finalPrice)}
          </span>
        </div>
      </div>
    </article>
  );
}
