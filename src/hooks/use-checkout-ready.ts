"use client";

import { useCartStore } from "@/store/useCartStore";
import { useCheckoutStore } from "@/store/useCheckoutStore";

export function useCheckoutReady() {
  const cartReady = useCartStore((state) => state.hasHydrated);
  const checkoutReady = useCheckoutStore((state) => state.hasHydrated);
  return cartReady && checkoutReady;
}
