"use client";

import { browserStorage } from "@/lib/browser-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isValidAddress } from "@/lib/address";
import type { ShippingDeliveryDate } from "@/lib/shipping-options";
import type { UserAddress } from "@/types/user";

export type ServiceType = "express" | "normal";
export type ShippingMethod = "tipax_cod";

interface CheckoutState {
  hasHydrated: boolean;
  finishHydration: () => void;
  selectedDate: ShippingDeliveryDate | null;
  selectedSlot: string | null;
  serviceType: ServiceType;
  shippingMethod: ShippingMethod;
  isLegalOrder: boolean;
  selectedAddress: UserAddress | null;
  setSelectedDate: (date: ShippingDeliveryDate | null) => void;
  setSelectedSlot: (slot: string | null) => void;
  setServiceType: (type: ServiceType) => void;
  setShippingMethod: (method: ShippingMethod) => void;
  setSelectedAddress: (address: UserAddress | null) => void;
  toggleLegalOrder: () => void;
  canProceedToPayment: () => boolean;
}

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      finishHydration: () => set({ hasHydrated: true }),
      selectedDate: null,
      selectedSlot: null,
      serviceType: "express",
      shippingMethod: "tipax_cod",
      isLegalOrder: false,
      selectedAddress: null,

      setSelectedDate: (date) => set({ selectedDate: date }),
      setSelectedSlot: (slot) => set({ selectedSlot: slot }),
      setServiceType: (type) => set({ serviceType: type }),
      setShippingMethod: (method) => set({ shippingMethod: method }),
      setSelectedAddress: (address) => set({ selectedAddress: address }),
      toggleLegalOrder: () =>
        set((state) => ({ isLegalOrder: !state.isLegalOrder })),

      canProceedToPayment: () => {
        const { selectedDate, selectedSlot, selectedAddress } = get();
        return (
          selectedDate !== null &&
          selectedSlot !== null &&
          isValidAddress(selectedAddress)
        );
      },
    }),
    {
      name: "lamerd-checkout",
      skipHydration: true,
      storage: createJSONStorage(() => browserStorage),
      partialize: (state) => ({
        selectedDate: state.selectedDate,
        selectedSlot: state.selectedSlot,
        serviceType: state.serviceType,
        shippingMethod: state.shippingMethod,
        isLegalOrder: state.isLegalOrder,
        selectedAddress: state.selectedAddress,
      }),
    },
  ),
);
