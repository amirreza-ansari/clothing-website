import Link from "next/link";
import { ChevronLeft, Home } from "lucide-react";
import type { BreadcrumbItem } from "@/types/product-detail";

interface ProductBreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function ProductBreadcrumb({ items }: ProductBreadcrumbProps) {
  return (
    <nav
      aria-label="مسیر محصول"
      className="flex items-center gap-2 overflow-x-auto text-sm"
    >
      {items.map((item, index) => {
        const isCurrent = index === items.length - 1;

        return (
          <span key={`${item.label}-${index}`} className="flex shrink-0 items-center gap-2">
            {index > 0 ? (
              <ChevronLeft className="size-4 text-muted-foreground/60" />
            ) : null}

            {item.href && !isCurrent ? (
              <Link
                href={item.href}
                className="flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {index === 0 ? <Home className="size-4" /> : null}
                {item.label}
              </Link>
            ) : (
              <span className={isCurrent ? "font-bold text-foreground" : "font-medium text-muted-foreground"}>
                {index === 0 ? <Home className="ml-1 inline size-4" /> : null}
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
