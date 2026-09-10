"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { demoCartItems } from "@/data/cart-demo";
import type { CartItem, CartProductInput } from "@/types/cart";

interface CartState {
  items: CartItem[];
  addItem: (
    product: CartProductInput,
    quantity?: number,
    options?: { giftWrap?: boolean },
  ) => void;
  removeItem: (productId: string) => void;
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
  const maxQuantity = stock > 0 ? stock : Math.max(quantity, 1);
  return Math.min(Math.max(Math.round(quantity), 1), maxQuantity);
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: demoCartItems,

      addItem: (product, quantity = 1, options = {}) =>
        set((state) => {
          const existingItem = state.items.find(
            (item) => item.productId === product.productId,
          );

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.productId === product.productId
                  ? {
                      ...item,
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
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);
