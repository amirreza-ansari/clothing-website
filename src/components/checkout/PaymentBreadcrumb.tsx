import Link from "next/link";
import { ChevronLeft, Home } from "lucide-react";

export default function PaymentBreadcrumb() {
  return (
    <nav aria-label="مسیر صفحه" className="flex items-center gap-2 text-sm">
      <Link
        href="/"
        className="flex shrink-0 items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <Home className="size-4" />
        صفحه اصلی
      </Link>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60" />
      <Link
        href="/cart"
        className="font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        تسویه حساب
      </Link>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60" />
      <Link
        href="/checkout/shipping"
        className="font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        شیوه و زمان ارسال
      </Link>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground/60" />
      <span className="font-bold text-foreground">پرداخت</span>
    </nav>
  );
}
