"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgePercent,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Laptop,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Zap,
} from "lucide-react";
import NavbarClient from "@/components/landing/NavbarClient";
import Footer from "@/components/landing/Footer";
import ShippingBreadcrumb from "./ShippingBreadcrumb";
import AddressStep from "./AddressStep";
import { Button } from "@/components/ui/button";
import { formatNumber, formatToman } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  getFallbackDeliveryDates,
  getFallbackTimeSlots,
  type ShippingDeliveryDate,
  type ShippingTimeSlot,
} from "@/lib/shipping-options";
import { useCartStore } from "@/store/useCartStore";
import { useCheckoutStore } from "@/store/useCheckoutStore";
import type { CartItem } from "@/types/cart";
import type { AuthUser } from "@/types/user";

import { PACKAGING_FEE } from "@/lib/checkout-config";
import { useCheckoutReady } from "@/hooks/use-checkout-ready";
import { PageLoading } from "@/components/feedback/Loading";

const SERVICE_OPTIONS = [
  {
    id: "express",
    title: "سرویس فوری",
    subtitle: "۱ تا ۲ روز کاری",
    icon: Zap,
  },
  {
    id: "normal",
    title: "سرویس معمولی",
    subtitle: "۲ تا ۳ روز کاری",
    icon: Truck,
  },
] as const;


function useCartSummary() {
  const isClientReady = useCheckoutReady();
  const items = useCartStore((state) => state.items);
  const totalItemsCount = useCartStore((state) => state.totalItemsCount());
  const subtotalPrice = useCartStore((state) => state.subtotalPrice());
  const totalDiscount = useCartStore((state) => state.totalDiscount());
  const cartFinalPrice = useCartStore((state) => state.finalPrice());
  const checkoutCanProceed = useCheckoutStore((state) =>
    state.canProceedToPayment(),
  );

  return {
    isClientReady,
    items,
    totalItemsCount,
    subtotalPrice,
    totalDiscount,
    payableTotal: cartFinalPrice + PACKAGING_FEE,
    canProceed: isClientReady && items.length > 0 && checkoutCanProceed,
  };
}

function ItemImage({ item }: { item: CartItem }) {
  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-blue-600">
      {item.image ? (
        // The demo cart can contain generated data-URI images, so Next Image is not suitable here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <Laptop className="size-8" />
      )}
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: typeof Truck;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon className="size-5" />
      </span>
      <h2 className="text-lg font-black text-foreground">{children}</h2>
    </div>
  );
}

function DateSkeleton() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="h-28 min-w-[104px] flex-1 animate-pulse rounded-2xl bg-muted"
        />
      ))}
    </div>
  );
}

function SlotSkeleton() {
  return (
    <div className="flex gap-3">
      <div className="h-14 flex-1 animate-pulse rounded-full bg-muted" />
      <div className="h-14 flex-1 animate-pulse rounded-full bg-muted" />
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((item) => (
        <div key={item} className="h-20 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

function OrderSummary() {
  const {
    isClientReady,
    items,
    totalItemsCount,
    subtotalPrice,
    totalDiscount,
    payableTotal,
    canProceed,
  } = useCartSummary();

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-center gap-2">
        <ShoppingCart className="size-5 text-blue-600" />
        <h2 className="text-lg font-black text-foreground">خلاصه سفارش</h2>
      </div>

      <div className="mt-5">
        {!isClientReady ? (
          <SummarySkeleton />
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-black leading-7 text-foreground">
                    {item.name}
                  </h3>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {item.specs.cpu} | {item.specs.ram} | {item.specs.storage}
                  </p>
                  <div className="mt-2 text-sm font-bold text-foreground">
                    {formatToman(item.finalPrice)}
                  </div>
                  {item.discountPercent > 0 ? (
                    <div className="mt-0.5 text-xs text-muted-foreground line-through">
                      {formatToman(item.originalPrice)}
                    </div>
                  ) : null}
                </div>

                <div className="shrink-0 text-center">
                  <ItemImage item={item} />
                  <span className="mt-1 block text-[11px] font-bold text-muted-foreground">
                    × {formatNumber(item.quantity)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="my-5 h-px bg-border" />

      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">تعداد کالاها</dt>
          <dd className="font-bold text-foreground">
            {isClientReady ? `${formatNumber(totalItemsCount)} کالا` : "—"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">جمع کالاها</dt>
          <dd className="font-bold text-foreground">
            {isClientReady ? formatToman(subtotalPrice) : "—"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <BadgePercent className="size-4 text-accent" />
            تخفیف‌ها
          </dt>
          <dd className="font-black text-accent">
            {isClientReady ? `-${formatToman(totalDiscount)}` : "—"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Truck className="size-4 text-blue-600" />
            هزینه بسته‌بندی و ارسال
          </dt>
          <dd className="font-bold text-foreground">
            {formatToman(PACKAGING_FEE)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between gap-4">
        <span className="font-black text-foreground">مبلغ قابل پرداخت</span>
        <span className="text-xl font-black leading-none text-blue-600">
          {isClientReady ? formatToman(payableTotal) : "—"}
        </span>
      </div>

      {canProceed ? (
        <Button asChild className="mt-5 h-12 w-full bg-blue-600 text-base hover:bg-blue-700">
          <Link href="/checkout/payment">
            <ArrowLeft className="size-4" />
            ادامه و رفتن به پرداخت
          </Link>
        </Button>
      ) : (
        <Button
          disabled
          className="mt-5 h-12 w-full bg-blue-600 text-base hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500"
        >
          <ArrowLeft className="size-4" />
          آدرس و شیوه و زمان ارسال را انتخاب کنید
        </Button>
      )}
    </div>
  );
}

function MobileCheckoutBar() {
  const { isClientReady, payableTotal, canProceed } = useCartSummary();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold text-muted-foreground">
            مبلغ قابل پرداخت
          </div>
          <div className="mt-1 text-lg font-black leading-none text-blue-600">
            {isClientReady ? formatToman(payableTotal) : "—"}
          </div>
        </div>

        {canProceed ? (
          <Button asChild className="h-11 bg-blue-600 hover:bg-blue-700">
            <Link href="/checkout/payment">
              <ArrowLeft className="size-4" />
              ادامه و رفتن به پرداخت
            </Link>
          </Button>
        ) : (
          <Button
            disabled
            className="h-11 bg-blue-600 text-xs hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500"
          >
            <ArrowLeft className="size-4" />
            انتخاب آدرس، شیوه و زمان ارسال
          </Button>
        )}
      </div>
    </div>
  );
}

function ShippingMethodCard() {
  const isClientReady = useCheckoutReady();
  const persistedServiceType = useCheckoutStore((state) => state.serviceType);
  const setServiceType = useCheckoutStore((state) => state.setServiceType);
  const serviceType = isClientReady ? persistedServiceType : "express";

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <SectionTitle icon={Truck}>شیوه ارسال</SectionTitle>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex size-12 items-center justify-center rounded-xl bg-emerald-500 text-sm font-black text-white">
          TIPAX
        </div>
        <div>
          <div className="text-base font-black text-foreground">تیپاکس</div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            ارسال توسط شرکت ضایاپست‌پارسی سریع، مطمئن و با پوشش سراسری کشور
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">
          <ShieldCheck className="size-4 text-blue-600" />
          بیمهٔ آنلاین
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">
          <Truck className="size-4 text-blue-600" />
          پیگیری آنلاین
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        {SERVICE_OPTIONS.map((option) => {
          const isSelected = serviceType === option.id;

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setServiceType(option.id)}
              className={cn(
                "relative min-h-24 rounded-2xl border p-4 text-right transition-colors",
                isSelected
                  ? "border-blue-600 bg-blue-50"
                  : "border-border bg-card hover:border-blue-300",
              )}
            >
              {isSelected ? (
                <CheckCircle2 className="absolute top-2 left-2 size-5 text-blue-600" />
              ) : null}

              <option.icon
                className={cn(
                  "size-6",
                  isSelected ? "text-blue-600" : "text-muted-foreground",
                )}
              />
              <div
                className={cn(
                  "mt-3 text-sm font-black",
                  isSelected ? "text-blue-700" : "text-foreground",
                )}
              >
                {option.title}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {option.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-6 text-blue-700">
        <Info className="mt-0.5 size-4 shrink-0" />
        هزینه ارسال پس‌کرایه است و درب منزل، طبق تعرفه رسمی تیپاکس دریافت می‌شود.
      </div>
    </section>
  );
}

interface DatePickerProps {
  dates: ShippingDeliveryDate[];
  isLoading: boolean;
}

function DeliveryDatePicker({ dates, isLoading }: DatePickerProps) {
  const selectedDate = useCheckoutStore((state) => state.selectedDate);
  const setSelectedDate = useCheckoutStore((state) => state.setSelectedDate);
  const setSelectedSlot = useCheckoutStore((state) => state.setSelectedSlot);

  if (isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <SectionTitle icon={CalendarDays}>انتخاب تاریخ ارسال</SectionTitle>
        <div className="mt-5">
          <DateSkeleton />
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <SectionTitle icon={CalendarDays}>انتخاب تاریخ ارسال</SectionTitle>

      <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
        {dates.map((date) => {
          const isSelected = selectedDate?.fullDate === date.fullDate;

          return (
            <button
              key={date.fullDate}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedDate(date);
                setSelectedSlot(null);
              }}
              className={cn(
                "flex min-w-[104px] flex-1 flex-col items-center justify-center rounded-2xl border px-3 py-5 text-center transition-colors",
                isSelected
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-transparent bg-muted text-foreground hover:bg-blue-50",
              )}
            >
              <span
                className={cn(
                  "text-xs font-bold",
                  isSelected ? "text-blue-50" : "text-muted-foreground",
                )}
              >
                {date.dayName}
              </span>
              <span className="mt-2 text-3xl font-black leading-none">
                {date.dayNumber}
              </span>
              <span
                className={cn(
                  "mt-2 text-xs font-bold",
                  isSelected ? "text-blue-50" : "text-muted-foreground",
                )}
              >
                {date.monthName}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface TimeSlotsProps {
  slots: ShippingTimeSlot[];
  isLoading: boolean;
}

function DeliveryTimeSlots({ slots, isLoading }: TimeSlotsProps) {
  const selectedSlot = useCheckoutStore((state) => state.selectedSlot);
  const setSelectedSlot = useCheckoutStore((state) => state.setSelectedSlot);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <SectionTitle icon={Clock}>انتخاب بازه زمانی تحویل</SectionTitle>

      <div className="mt-5">
        {isLoading ? (
          <SlotSkeleton />
        ) : (
          <div className="flex gap-3">
            {slots.map((slot) => {
              const isSelected = selectedSlot === slot.id;

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={slot.disabled}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedSlot(slot.id)}
                  className={cn(
                    "relative flex h-14 flex-1 items-center justify-center rounded-full border px-4 text-sm font-black transition-colors",
                    isSelected
                      ? "border-blue-600 bg-white text-blue-700"
                      : slot.disabled
                        ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground"
                        : "border-border bg-card text-foreground hover:border-blue-300",
                  )}
                >
                  {isSelected ? (
                    <span className="absolute top-2 left-2 flex size-5 items-center justify-center rounded-full bg-blue-600 text-white">
                      <Check className="size-3.5" />
                    </span>
                  ) : null}
                  {slot.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function ShippingInfoAccordion() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-2xl bg-muted">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-right"
      >
        <span className="flex items-center gap-2 font-black text-foreground">
          <Info className="size-5 text-blue-600" />
          اطلاعات ارسال و پرداخت
        </span>
        <ChevronDown
          className={cn(
            "size-5 text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen ? (
        <div className="space-y-3 border-t border-border px-4 pb-5 pt-4 text-sm leading-7 text-muted-foreground">
          <p>
            هزینه ارسال سفارش پس‌کرایه است و هنگام تحویل مرسوله درب منزل، مطابق
            تعرفه رسمی تیپاکس دریافت می‌شود.
          </p>
          <p>
            پس از ثبت سفارش، کد رهگیری تیپاکس برای شما پیامک می‌شود و می‌توانید
            مرسوله را به‌صورت آنلاین دنبال کنید.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function LegalOrderCard() {
  const isClientReady = useCheckoutReady();
  const persistedLegalOrder = useCheckoutStore((state) => state.isLegalOrder);
  const toggleLegalOrder = useCheckoutStore((state) => state.toggleLegalOrder);
  const isLegalOrder = isClientReady && persistedLegalOrder;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={toggleLegalOrder}
          aria-pressed={isLegalOrder}
          className="flex items-center gap-3 text-right"
        >
          <span
            className={cn(
              "flex size-6 items-center justify-center rounded-md border-2 transition-colors",
              isLegalOrder
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-300 bg-white",
            )}
          >
            {isLegalOrder ? <Check className="size-4" /> : null}
          </span>
          <span className="text-base font-black text-foreground">
            سفارش حقوقی ثبت شود
          </span>
        </button>

        <Button
          variant="outline"
          className="border-blue-600 text-blue-600 hover:bg-blue-50"
        >
          تکمیل اطلاعات حقوقی
        </Button>
      </div>

      <p className="mt-4 text-center text-xs leading-6 text-blue-600">
        اطلاعات حقوقی شما ثبت نشده است. برای خرید به صورت حقوقی، در قسمت حساب
        کاربری گزینه ویرایش خرید خود را تکمیل کنید.
      </p>
    </section>
  );
}

export default function ShippingPage({ user }: { user: AuthUser | null }) {
  const router = useRouter();
  const isClientReady = useCheckoutReady();
  const cartIsEmpty = useCartStore((state) => state.items.length === 0);
  const [dates, setDates] = useState<ShippingDeliveryDate[]>([]);
  const [slots, setSlots] = useState<ShippingTimeSlot[]>([]);
  const [isLoadingDates, setIsLoadingDates] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const selectedDate = useCheckoutStore((state) => state.selectedDate);

  useEffect(() => {
    if (isClientReady && cartIsEmpty) {
      router.replace("/cart");
    }
  }, [cartIsEmpty, isClientReady, router]);

  useEffect(() => {
    if (!toast) return;

    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;

    async function loadDates() {
      setIsLoadingDates(true);

      try {
        const response = await fetch("/api/shipping/dates", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("dates request failed");
        }

        const payload = (await response.json()) as {
          dates?: ShippingDeliveryDate[];
        };

        if (!Array.isArray(payload.dates) || payload.dates.length === 0) {
          throw new Error("dates response is empty");
        }

        if (!cancelled) {
          setDates(payload.dates);

          const currentDate = useCheckoutStore.getState().selectedDate;
          const currentDateIsAvailable =
            currentDate !== null &&
            payload.dates.some(
              (date) => date.fullDate === currentDate.fullDate,
            );

          if (!currentDateIsAvailable) {
            useCheckoutStore.getState().setSelectedDate(payload.dates[0]);
            useCheckoutStore.getState().setSelectedSlot(null);
          }
        }
      } catch {
        const fallbackDates = getFallbackDeliveryDates();

        if (!cancelled) {
          setDates(fallbackDates);

          const currentDate = useCheckoutStore.getState().selectedDate;
          const currentDateIsAvailable =
            currentDate !== null &&
            fallbackDates.some(
              (date) => date.fullDate === currentDate.fullDate,
            );

          if (!currentDateIsAvailable) {
            useCheckoutStore.getState().setSelectedDate(fallbackDates[0]);
            useCheckoutStore.getState().setSelectedSlot(null);
          }

          setToast(
            "دریافت تاریخ‌های ارسال با خطا مواجه شد؛ تاریخ‌های پیش‌فرض نمایش داده می‌شود.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDates(false);
        }
      }
    }

    void loadDates();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedDate) {
      return;
    }

    let cancelled = false;
    const activeDate = selectedDate;

    async function loadSlots() {
      setIsLoadingSlots(true);

      try {
        const response = await fetch(
          `/api/shipping/slots?date=${encodeURIComponent(activeDate.fullDate)}`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error("slots request failed");
        }

        const payload = (await response.json()) as {
          slots?: ShippingTimeSlot[];
        };

        if (!Array.isArray(payload.slots) || payload.slots.length === 0) {
          throw new Error("slots response is empty");
        }

        if (!cancelled) {
          setSlots(payload.slots);

          const currentSlot = useCheckoutStore.getState().selectedSlot;
          const currentSlotStillAvailable = payload.slots.some(
            (slot) => slot.id === currentSlot && !slot.disabled,
          );

          if (!currentSlotStillAvailable) {
            const firstAvailable = payload.slots.find((slot) => !slot.disabled);
            useCheckoutStore.getState().setSelectedSlot(
              firstAvailable?.id ?? null,
            );
          }
        }
      } catch {
        const fallbackSlots = getFallbackTimeSlots();

        if (!cancelled) {
          setSlots(fallbackSlots);

          const currentSlot = useCheckoutStore.getState().selectedSlot;
          const currentSlotStillAvailable = fallbackSlots.some(
            (slot) => slot.id === currentSlot && !slot.disabled,
          );

          if (!currentSlotStillAvailable) {
            const firstAvailable = fallbackSlots.find(
              (slot) => !slot.disabled,
            );
            useCheckoutStore.getState().setSelectedSlot(
              firstAvailable?.id ?? null,
            );
          }

          setToast(
            "دریافت بازه‌های زمانی تحویل با خطا مواجه شد؛ بازه‌های پیش‌فرض نمایش داده می‌شود.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSlots(false);
        }
      }
    }

    void loadSlots();

    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  if (!isClientReady) return <PageLoading />;

  return (
    <div className="min-h-screen bg-background">
      <NavbarClient user={user} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-6">
        <ShippingBreadcrumb />

        <h1 className="mt-5 text-2xl font-black text-foreground sm:text-3xl">
          اطلاعات ارسال
        </h1>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-6">
            <AddressStep
              user={user}
              initialAddresses={user?.addresses ?? []}
            />

            <ShippingMethodCard />
            <DeliveryDatePicker dates={dates} isLoading={isLoadingDates} />
            <DeliveryTimeSlots slots={slots} isLoading={isLoadingSlots} />
            <ShippingInfoAccordion />
          </div>

          <aside className="hidden lg:sticky lg:top-40 lg:block">
            <OrderSummary />
          </aside>
        </div>

        <div className="mt-6">
          <LegalOrderCard />
        </div>

        <div className="h-24 lg:hidden" />
      </main>

      <Footer />
      <MobileCheckoutBar />

      {toast ? (
        <div
          role="status"
          className="fixed top-24 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-center text-sm font-bold leading-6 text-blue-700 shadow-card"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
