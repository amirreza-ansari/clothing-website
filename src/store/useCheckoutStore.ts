"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ShippingDeliveryDate } from "@/lib/shipping-options";

export type ServiceType = "express" | "normal";
export type ShippingMethod = "tipax_cod";

interface CheckoutState {
  selectedDate: ShippingDeliveryDate | null;
  selectedSlot: string | null;
  serviceType: ServiceType;
  shippingMethod: ShippingMethod;
  isLegalOrder: boolean;
  setSelectedDate: (date: ShippingDeliveryDate | null) => void;
  setSelectedSlot: (slot: string | null) => void;
  setServiceType: (type: ServiceType) => void;
  setShippingMethod: (method: ShippingMethod) => void;
  toggleLegalOrder: () => void;
  canProceedToPayment: () => boolean;
}

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set, get) => ({
      selectedDate: null,
      selectedSlot: null,
      serviceType: "express",
      shippingMethod: "tipax_cod",
      isLegalOrder: false,

      setSelectedDate: (date) => set({ selectedDate: date }),
      setSelectedSlot: (slot) => set({ selectedSlot: slot }),
      setServiceType: (type) => set({ serviceType: type }),
      setShippingMethod: (method) => set({ shippingMethod: method }),
      toggleLegalOrder: () =>
        set((state) => ({ isLegalOrder: !state.isLegalOrder })),

      canProceedToPayment: () => {
        const { selectedDate, selectedSlot } = get();
        return selectedDate !== null && selectedSlot !== null;
      },
    }),
    {
      name: "lamerd-checkout",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedDate: state.selectedDate,
        selectedSlot: state.selectedSlot,
        serviceType: state.serviceType,
        shippingMethod: state.shippingMethod,
        isLegalOrder: state.isLegalOrder,
      }),
    },
  ),
);
