"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { fetchJson } from "@/lib/http";
import { isProductList } from "@/lib/catalog/contracts";
import { toCartProductInputFromProduct } from "@/lib/cart";
import { useCheckoutStore } from "@/store/useCheckoutStore";
import { useCartStore } from "@/store/useCartStore";

export default function CartStoreHydrator() {
  const pathname = usePathname();
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const productIds = useCartStore((state) => state.items.map((item) => item.productId).sort().join(","));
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

  useEffect(() => {
    if (!hasHydrated || !productIds) return;
    const ids = productIds.split(",").filter((id) => /^[a-f\d]{24}$/i.test(id));
    if (!ids.length) return;
    let controller: AbortController | undefined;
    async function refreshPrices() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      try {
        const products = await fetchJson(
          `/api/cart/products?ids=${encodeURIComponent(ids.slice(0, 100).join(","))}`,
          isProductList, current.signal,
        );
        if (!current.signal.aborted) useCartStore.getState().syncPrices(products.map(toCartProductInputFromProduct));
      } catch {
        // Keep the saved cart on a network failure; checkout validates prices on the server.
      }
    }
    void refreshPrices();
    window.addEventListener("focus", refreshPrices);
    return () => {
      controller?.abort();
      window.removeEventListener("focus", refreshPrices);
    };
  }, [hasHydrated, pathname, productIds]);

  return null;
}
