import { ArrowUpLeft, PackageSearch } from "lucide-react";
import type { BlogProduct } from "@/types/blog";
import { formatToman } from "@/lib/format";
import { productPath } from "@/lib/urls";
import BlogImage from "./BlogImage";

export default function BlogProductCard({
  product,
  interactive = true,
}: {
  product: BlogProduct | null;
  interactive?: boolean;
}) {
  if (!product)
    return (
      <div className="blog-product-card flex items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">
        <PackageSearch className="size-6 shrink-0" />
        این محصول دیگر در فروشگاه موجود نیست.
      </div>
    );
  const contents = (
    <>
      <div className="flex w-24 shrink-0 items-center rounded-xl bg-white p-2 sm:w-36">
        <BlogImage
          key={product.image}
          src={product.image}
          alt={product.name}
          className="aspect-square w-full object-contain"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <span className="block text-[11px] font-bold text-primary">
          محصول پیشنهادی
        </span>
        <strong className="block text-sm leading-7 text-foreground sm:text-base">
          {product.name}
        </strong>
        {product.stock > 0 ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {product.price > product.finalPrice && (
              <del className="text-xs text-muted-foreground">
                {formatToman(product.price)}
              </del>
            )}
            <span className="text-sm font-black text-primary sm:text-base">
              {formatToman(product.finalPrice)}
            </span>
          </div>
        ) : (
          <span className="block text-sm font-bold text-muted-foreground">
            ناموجود
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
          مشاهده محصول <ArrowUpLeft size={15} />
        </span>
      </div>
    </>
  );
  const className =
    "blog-product-card flex items-center gap-4 rounded-2xl border border-primary/20 bg-card p-4 sm:gap-6 sm:p-5";
  return interactive ? (
    <a
      href={productPath(product.slug)}
      className={`${className} transition-colors hover:border-primary/60`}
      aria-label={`مشاهده محصول ${product.name}`}
    >
      {contents}
    </a>
  ) : (
    <div className={className}>{contents}</div>
  );
}
