import { BadgeCheck, LockKeyhole, ShieldCheck, Store, Truck } from "lucide-react";
import { formatNumber } from "@/lib/format";
import AddToCartButton from "./AddToCartButton";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import type { ProductDetail } from "@/types/product-detail";

interface BuyBoxProps {
  product: ProductDetail;
  isFavorite?: boolean;
}

const trustItems = [
  { icon: LockKeyhole, label: "پرداخت امن" },
  { icon: BadgeCheck, label: "ضمانت اصالت کالا" },
  { icon: Truck, label: "ارسال سریع" },
];

export default function BuyBox({ product, isFavorite = false }: BuyBoxProps) {
  const hasDiscount = product.discountPercent > 0 && product.finalPrice < product.price;

  return (
    <aside className="rounded-3xl border border-primary/15 bg-card p-5 shadow-xl shadow-primary/5 sm:p-6">
      <div className="space-y-4 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
            <Store className="size-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">فروشنده</div>
            <div className="text-sm font-extrabold text-foreground">{product.seller}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">گارانتی</div>
            <div className="text-sm font-extrabold text-foreground">{product.warranty || "اطلاعات گارانتی ثبت نشده"}</div>
          </div>
        </div>

        <div className={`flex items-center gap-2 rounded-xl px-3 py-2.5 ${product.stock > 0 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}>
          <span className="size-2 rounded-full bg-current" />
          <span className="text-sm font-extrabold">{product.stock > 0 ? "موجود در انبار" : "در حال حاضر ناموجود"}</span>
        </div>
      </div>

      <div className="pt-5">
        {hasDiscount ? (
          <div className="mb-2 flex items-center gap-2">
            <span className="text-sm text-muted-foreground line-through">
              {formatNumber(product.price)}
            </span>
            <span className="rounded-md bg-red-100 px-1.5 py-0.5 text-xs font-black text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {formatNumber(product.discountPercent)}٪
            </span>
          </div>
        ) : null}

        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[11px] text-muted-foreground">قیمت نهایی</div>
            <div className="mt-1 flex items-end gap-1.5">
              <span className="text-2xl font-black leading-none tracking-tight text-foreground">
                {formatNumber(product.finalPrice)}
              </span>
              <span className="text-sm font-bold text-muted-foreground">تومان</span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)_3.25rem] gap-2">
          <AddToCartButton product={product} className="h-12 text-sm" />
          <FavoriteButton
            productId={product._id}
            isFavorite={isFavorite}
            className="h-12 w-12"
          />
        </div>

        <ul className="mt-5 space-y-2.5 border-t border-border pt-5">
          {trustItems.map((item) => (
            <li key={item.label} className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <item.icon className="size-4 text-primary" />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
