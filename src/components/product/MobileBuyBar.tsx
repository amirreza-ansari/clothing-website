import { formatNumber } from "@/lib/format";
import AddToCartButton from "./AddToCartButton";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import type { ProductDetail } from "@/types/product-detail";

interface MobileBuyBarProps {
  product: ProductDetail;
  isFavorite?: boolean;
}

export default function MobileBuyBar({
  product,
  isFavorite = false,
}: MobileBuyBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div>
          <div className="text-[10px] text-muted-foreground">قیمت نهایی</div>
          <div className="flex items-end gap-1">
            <span className="text-lg font-black leading-none text-accent">
              {formatNumber(product.finalPrice)}
            </span>
            <span className="text-[10px] font-bold text-muted-foreground">تومان</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <FavoriteButton
            productId={product._id}
            isFavorite={isFavorite}
            className="size-11 shrink-0"
          />
          <AddToCartButton product={product} className="h-11 max-w-52" />
        </div>
      </div>
    </div>
  );
}
