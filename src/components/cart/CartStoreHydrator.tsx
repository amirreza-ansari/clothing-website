"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/useCartStore";

export default function CartStoreHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return null;
}
