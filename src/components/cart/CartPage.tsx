"use client";

import { LoadingStatus, Skeleton } from "@/components/feedback/Loading";
import NavbarClient from "@/components/landing/NavbarClient";
import Footer from "@/components/landing/Footer";
import CartBreadcrumb from "./CartBreadcrumb";
import CartItemList from "./CartItemList";
import CartMobileCheckoutBar from "./CartMobileCheckoutBar";
import CartSummary from "./CartSummary";
import EmptyCart from "./EmptyCart";
import type { AuthUser } from "@/types/user";
import { useCartStore } from "@/store/useCartStore";

export default function CartPage({ user }: { user: AuthUser | null }) {
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const hasItems = useCartStore((state) => state.items.length > 0);

  return (
    <div className="min-h-screen bg-background">
      <NavbarClient user={user} />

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

        <div className="h-24 lg:hidden" />
      </main>

      <Footer />
      {hasItems ? <CartMobileCheckoutBar /> : null}
    </div>
  );
}
