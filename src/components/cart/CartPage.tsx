"use client";

import { LoadingStatus, Skeleton } from "@/components/feedback/Loading";
import CartBreadcrumb from "./CartBreadcrumb";
import CartItemList from "./CartItemList";
import CartMobileCheckoutBar from "./CartMobileCheckoutBar";
import CartSummary from "./CartSummary";
import EmptyCart from "./EmptyCart";
import type { AuthUser } from "@/types/user";
import { useCartStore } from "@/store/useCartStore";

export default function CartPage({ navbar, footer }: { user: AuthUser | null; navbar: React.ReactNode; footer: React.ReactNode }) {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const hasItems = useCartStore((state) => state.items.length > 0);

  return (
    <div className={`min-h-screen bg-background ${hasItems ? "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}>
      {navbar}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-6">
        <CartBreadcrumb />

        <h1 className="mt-5 text-2xl font-black text-foreground sm:text-3xl">
          سبد خرید
        </h1>

        {!hasHydrated ? <div className="mt-5"><LoadingStatus label="در حال آماده‌سازی سبد خرید" /><Skeleton className="h-64 w-full" /></div> : hasItems ? (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <CartItemList />
            <CartSummary />
          </div>
        ) : (
          <div className="mt-5">
            <EmptyCart />
          </div>
        )}

      </main>

      {footer}
      {hasItems ? <CartMobileCheckoutBar /> : null}
    </div>
  );
}
