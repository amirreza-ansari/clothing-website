"use client";

import { browserStorage } from "@/lib/browser-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem, CartProductInput } from "@/types/cart";

interface CartState {
  hasHydrated: boolean;
  finishHydration: () => void;
  items: CartItem[];
  addItem: (
    product: CartProductInput,
    quantity?: number,
    options?: { giftWrap?: boolean },
  ) => void;
  removeItem: (productId: string) => void;
  syncPrices: (products: Pick<CartProductInput, "productId" | "originalPrice" | "finalPrice" | "discountPercent">[]) => void;
  updateQuantity: (productId: string, newQuantity: number) => void;
  toggleGiftWrap: (productId: string) => void;
  clearCart: () => void;
  totalItemsCount: () => number;
  subtotalPrice: () => number;
  totalDiscount: () => number;
  finalPrice: () => number;
}

const sumQuantity = (items: CartItem[]) =>
  items.reduce((total, item) => total + item.quantity, 0);

const sumOriginalPrice = (items: CartItem[]) =>
  items.reduce((total, item) => total + item.originalPrice * item.quantity, 0);

const sumDiscount = (items: CartItem[]) =>
  items.reduce(
    (total, item) =>
      total + (item.originalPrice - item.finalPrice) * item.quantity,
    0,
  );

const clampQuantity = (quantity: number, stock: number) => {
  if (!Number.isFinite(stock) || stock <= 0) return 0;
  const safeQuantity = Number.isFinite(quantity) ? Math.round(quantity) : 1;
  return Math.min(Math.max(safeQuantity, 1), Math.floor(stock));
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      finishHydration: () => set({ hasHydrated: true }),
      items: [],

      addItem: (product, quantity = 1, options = {}) =>
        set((state) => {
          if (!Number.isFinite(product.stock) || product.stock < 1) return state;
          const existingItem = state.items.find(
            (item) => item.productId === product.productId,
          );

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.productId === product.productId
                  ? {
                      ...item,
                      ...product,
                      quantity: clampQuantity(
                        item.quantity + quantity,
                        product.stock,
                      ),
                    }
                  : item,
              ),
            };
          }

          const newItem: CartItem = {
            ...product,
            englishName: product.englishName || product.name,
            quantity: clampQuantity(quantity, product.stock),
            giftWrap: options.giftWrap ?? false,
          };

          return { items: [...state.items, newItem] };
        }),

      syncPrices: (products) =>
        set((state) => {
          const prices = new Map(products.map((product) => [product.productId, product]));
          return {
            items: state.items.map((item) => {
              const price = prices.get(item.productId);
              return price ? { ...item, originalPrice: price.originalPrice,
                finalPrice: price.finalPrice, discountPercent: price.discountPercent } : item;
            }),
          };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        })),

      updateQuantity: (productId, newQuantity) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  quantity: clampQuantity(newQuantity, item.stock),
                }
              : item,
          ),
        })),

      toggleGiftWrap: (productId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId
              ? { ...item, giftWrap: !item.giftWrap }
              : item,
          ),
        })),

      clearCart: () => set({ items: [] }),

      totalItemsCount: () => sumQuantity(get().items),
      subtotalPrice: () => sumOriginalPrice(get().items),
      totalDiscount: () => sumDiscount(get().items),
      finalPrice: () => sumOriginalPrice(get().items) - sumDiscount(get().items),
    }),
    {
      name: "lamerd-cart",
      storage: createJSONStorage(() => browserStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);
