"use client";

import { useEffect } from "react";
import { useCheckoutStore } from "@/store/useCheckoutStore";
import { useCartStore } from "@/store/useCartStore";

export default function CartStoreHydrator() {
  useEffect(() => {
    async function hydrate() {
      // Persistence may be unavailable or corrupt; finish rendering in-memory state.
      try { await useCartStore.persist.rehydrate(); }
      finally { useCartStore.getState().finishHydration(); }
      try { await useCheckoutStore.persist.rehydrate(); }
      finally { useCheckoutStore.getState().finishHydration(); }
    }
    void hydrate();
  }, []);

  return null;
}
