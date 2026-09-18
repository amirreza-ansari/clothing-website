"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/useCartStore";
import { useCheckoutStore } from "@/store/useCheckoutStore";

/**
 * Empties the cart and the checkout selections after a payment that the server
 * confirmed as paid. The parent Server Component only renders this once the
 * order was verified in MongoDB, so a spoofed `?status=success` URL can never
 * reach it.
 */
export default function ClearCartOnPaidOrder({ orderId }: { orderId: string }) {
  useEffect(() => {
    // The cart store is hydrated lazily (skipHydration), so rehydrate first to
    // avoid a late hydration restoring the items we just cleared.
    void Promise.resolve(useCartStore.persist.rehydrate()).finally(() => {
      useCartStore.getState().clearCart();
      useCheckoutStore.getState().setSelectedDate(null);
      useCheckoutStore.getState().setSelectedSlot(null);
      useCheckoutStore.getState().setSelectedAddress(null);
    });
  }, [orderId]);

  return null;
}
