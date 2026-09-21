"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgePercent,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  Laptop,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Truck,
  WalletCards,
} from "lucide-react";
import PaymentBreadcrumb from "./PaymentBreadcrumb";
import { Button } from "@/components/ui/button";
import { formatNumber, formatToman } from "@/lib/format";
import { RequestError } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import { useCheckoutStore } from "@/store/useCheckoutStore";
import { formatPostalCode, isValidAddress } from "@/lib/address";
import type { AuthUser } from "@/types/user";

import { PACKAGING_FEE } from "@/lib/checkout-config";
import { useCheckoutReady } from "@/hooks/use-checkout-ready";
import { PageLoading } from "@/components/feedback/Loading";
import { previewCoupon } from "@/app/checkout/coupon-actions";

const SLOT_LABELS: Record<string, string> = {
  "15-16": "۱۵ تا ۱۶",
  "16-17": "۱۶ تا ۱۷",
};

const SERVICE_LABELS: Record<string, string> = {
  express: "سرویس فوری",
  normal: "سرویس معمولی",
};


function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: typeof Truck;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-primary">
        <Icon className="size-5" />
      </span>
      <h2 className="text-lg font-black text-foreground">{children}</h2>
    </div>
  );
}

function ItemImage({ item }: { item: ReturnType<typeof useCartStore.getState>["items"][number] }) {
  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-primary">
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

export default function PaymentPage({ navbar, footer }: { user: AuthUser | null; navbar: React.ReactNode; footer: React.ReactNode }) {
  const router = useRouter();
  const isClientReady = useCheckoutReady();
  const items = useCartStore((state) => state.items);
  const totalItemsCount = useCartStore((state) => state.totalItemsCount());
  const subtotalPrice = useCartStore((state) => state.subtotalPrice());
  const totalDiscount = useCartStore((state) => state.totalDiscount());
  const cartFinalPrice = useCartStore((state) => state.finalPrice());

  const selectedDate = useCheckoutStore((state) => state.selectedDate);
  const selectedSlot = useCheckoutStore((state) => state.selectedSlot);
  const serviceType = useCheckoutStore((state) => state.serviceType);
  const isLegalOrder = useCheckoutStore((state) => state.isLegalOrder);
  const selectedAddress = useCheckoutStore((state) => state.selectedAddress);

  const [paymentMethod, setPaymentMethod] = useState<"zarinpal" | "snapppay">(
    "zarinpal",
  );
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponQuote, setCouponQuote] = useState<{ code: string; discountAmount: number; subtotal: number; total: number; cartKey: string } | null>(null);
  const cartKey = JSON.stringify(items.map((item) => [item.productId, item.quantity, item.finalPrice]));
  const appliedCoupon = couponQuote?.cartKey === cartKey ? couponQuote : null;

  const canProceed =
    isClientReady &&
    items.length > 0 &&
    selectedDate !== null &&
    selectedSlot !== null &&
    isValidAddress(selectedAddress);
  const payableTotal = appliedCoupon?.total ?? cartFinalPrice + PACKAGING_FEE;

  async function applyCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isApplyingCoupon || isPaying) return;
    setIsApplyingCoupon(true);
    setCouponError(null);
    setCouponQuote(null);
    try {
      const result = await previewCoupon(couponCode, items.map((item) => ({ productId: item.productId, quantity: item.quantity })));
      if (result.error || !result.quote) setCouponError(result.error ?? "بررسی کد تخفیف انجام نشد.");
      else {
        setCouponQuote({ ...result.quote, cartKey });
        setCouponCode(result.quote.code);
      }
    } catch {
      setCouponError("ارتباط برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setIsApplyingCoupon(false);
    }
  }

  useEffect(() => {
    if (
      isClientReady &&
      (!items.length ||
        !selectedDate ||
        !selectedSlot ||
        !isValidAddress(selectedAddress))
    ) {
      router.replace("/checkout/shipping");
    }
  }, [
    isClientReady,
    items.length,
    router,
    selectedAddress,
    selectedDate,
    selectedSlot,
  ]);

  async function handlePay() {
    if (
      !canProceed ||
      isPaying ||
      isApplyingCoupon ||
      !selectedDate ||
      !selectedSlot ||
      !isValidAddress(selectedAddress)
    ) {
      return;
    }

    setIsPaying(true);
    setError(null);

    try {
      const response = await fetch("/api/payment/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            name: item.name,
            warranty: item.warranty,
            price: item.finalPrice,
            quantity: item.quantity,
          })),
          address: {
            postalCode: selectedAddress.postalCode,
            address: selectedAddress.address,
            city: selectedAddress.city,
            receiverName: selectedAddress.receiverName,
            receiverPhone: selectedAddress.receiverPhone,
          },
          shippingMethod: "tipax_cod",
          deliveryDate: selectedDate.fullDate,
          selectedSlot,
          serviceType,
          isLegalOrder,
          discountCode: appliedCoupon?.code ?? null,
          email: null,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        paymentUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.paymentUrl) {
        throw new RequestError(
          payload.error || "درخواست پرداخت با خطا مواجه شد. لطفا دوباره تلاش کنید.",
        );
      }

      window.location.assign(payload.paymentUrl);
    } catch (paymentError) {
      setError(
        paymentError instanceof RequestError
          ? paymentError.message
          : "درخواست پرداخت با خطا مواجه شد.",
      );
    } finally {
      setIsPaying(false);
    }
  }

  if (!isClientReady) return <PageLoading />;

  return (
    <div className="min-h-screen bg-background pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      {navbar}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-6">
        <PaymentBreadcrumb />

        <h1 className="mt-5 text-2xl font-black text-foreground sm:text-3xl">
          پرداخت سفارش
        </h1>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-6">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <SectionTitle icon={CreditCard}>روش پرداخت</SectionTitle>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  aria-pressed={paymentMethod === "zarinpal"}
                  onClick={() => setPaymentMethod("zarinpal")}
                  className={cn(
                    "relative flex w-full items-center gap-4 rounded-2xl border p-4 text-right transition-colors",
                    paymentMethod === "zarinpal"
                      ? "border-primary bg-blue-50"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  {paymentMethod === "zarinpal" ? (
                    <CheckCircle2 className="absolute top-3 left-3 size-5 text-primary" />
                  ) : null}
                  <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-white">
                    <WalletCards className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-black text-foreground">
                      درگاه پرداخت زرین‌پال
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                      پرداخت آنلاین با تمام کارت‌های عضو شتاب
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled
                  aria-pressed={paymentMethod === "snapppay"}
                  className="flex w-full cursor-not-allowed items-center gap-4 rounded-2xl border border-border bg-muted/60 p-4 text-right opacity-60"
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-white">
                    <CreditCard className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-black text-foreground">
                      اسنپ‌پی
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                      پرداخت اقساطی به‌زودی فعال می‌شود
                    </span>
                  </span>
                </button>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-muted p-3 text-xs leading-6 text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                پرداخت شما از طریق درگاه امن زرین‌پال انجام می‌شود و اطلاعات بانکی شما در
                لپ ایران ذخیره نمی‌شود.
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <SectionTitle icon={BadgePercent}>کد تخفیف</SectionTitle>
              <form onSubmit={applyCoupon} className="mt-4 space-y-3">
                <label htmlFor="coupon-code" className="block text-sm font-bold">کد تخفیف خود را وارد کنید</label>
                <div className="flex gap-2">
                  <input id="coupon-code" dir="ltr" autoComplete="off" maxLength={40} required value={couponCode}
                    disabled={isApplyingCoupon || isPaying || Boolean(appliedCoupon)}
                    onChange={(event) => { setCouponCode(event.target.value); setCouponQuote(null); setCouponError(null); }}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-left" />
                  {appliedCoupon ? <Button type="button" variant="outline" disabled={isPaying} onClick={() => { setCouponQuote(null); setCouponCode(""); setCouponError(null); }}>حذف کد</Button>
                    : <Button type="submit" disabled={!couponCode.trim() || isApplyingCoupon || isPaying}>{isApplyingCoupon ? "در حال بررسی…" : "اعمال کد"}</Button>}
                </div>
                {appliedCoupon && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">کد <bdi>{appliedCoupon.code}</bdi> اعمال شد؛ {formatToman(appliedCoupon.discountAmount)} تخفیف.</p>}
                {couponQuote && !appliedCoupon && <p role="status" className="text-sm text-muted-foreground">سبد خرید تغییر کرده است؛ کد تخفیف را دوباره اعمال کنید.</p>}
                {couponError && <p role="alert" className="text-sm text-destructive">{couponError}</p>}
                <p className="text-xs leading-6 text-muted-foreground">تخفیف روی مبلغ کالاها اعمال می‌شود. اعتبار کد و قیمت کالاها هنگام پرداخت دوباره بررسی می‌شود.</p>
              </form>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <SectionTitle icon={MapPin}>آدرس و اطلاعات ارسال</SectionTitle>

              <div className="mt-5 rounded-xl bg-muted p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-black text-foreground">
                      {selectedAddress?.receiverName ?? "انتخاب نشده"}
                    </div>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">
                      {selectedAddress?.address ?? "آدرس ارسال هنوز انتخاب نشده است."}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted-foreground">
                      {selectedAddress ? (
                        <>
                          <span>{selectedAddress.city}</span>
                          <span dir="ltr">
                            کد پستی: {formatPostalCode(selectedAddress.postalCode)}
                          </span>
                          <span dir="ltr">
                            {formatPostalCode(selectedAddress.receiverPhone)}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <Link
                    href="/checkout/shipping"
                    className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:text-primary/80"
                  >
                    تغییر
                    <ArrowLeft className="size-4" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <CalendarDays className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-muted-foreground">
                      تاریخ ارسال
                    </div>
                    <div className="mt-1 truncate text-sm font-black text-foreground">
                      {selectedDate
                        ? `${selectedDate.dayName} ${selectedDate.dayNumber} ${selectedDate.monthName}`
                        : "انتخاب نشده"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <Clock className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-muted-foreground">
                      بازه تحویل
                    </div>
                    <div className="mt-1 truncate text-sm font-black text-foreground">
                      {selectedSlot ? (SLOT_LABELS[selectedSlot] ?? selectedSlot) : "انتخاب نشده"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">
                  <Truck className="size-4 text-primary" />
                  {SERVICE_LABELS[serviceType] ?? "سرویس ارسال"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground">
                  {isLegalOrder ? "سفارش حقوقی" : "سفارش حقیقی"}
                </span>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <SectionTitle icon={ShoppingCart}>کالاهای سفارش</SectionTitle>

              <div className="mt-5 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-start justify-between gap-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <ItemImage item={item} />
                      <div className="min-w-0">
                        <h3 className="text-sm font-black leading-6 text-foreground">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {item.specs.cpu} | {item.specs.ram} | {item.specs.storage}
                        </p>
                        <div className="mt-1 text-[11px] font-bold text-muted-foreground">
                          تعداد: {formatNumber(item.quantity)}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-left">
                      <div className="text-sm font-black text-foreground">
                        {formatToman(item.finalPrice)}
                      </div>
                      {item.discountPercent > 0 ? (
                        <div className="mt-1 text-xs text-muted-foreground line-through">
                          {formatToman(item.originalPrice)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="rounded-2xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-40">
            <div className="flex items-center gap-2 border-b border-border pb-4">
              <ShoppingCart className="size-5 text-primary" />
              <h2 className="text-lg font-black text-foreground">خلاصه پرداخت</h2>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">تعداد کالاها</dt>
                <dd className="font-bold text-foreground">
                  {formatNumber(totalItemsCount)} کالا
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">{appliedCoupon ? "جمع کالاها پس از تخفیف" : "جمع کالاها"}</dt>
                <dd className="font-bold text-foreground">
                  {formatToman(appliedCoupon?.subtotal ?? subtotalPrice)}
                </dd>
              </div>

              {!appliedCoupon && <div className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <BadgePercent className="size-4 text-accent" />
                  تخفیف کالاها
                </dt>
                <dd className="font-black text-accent">
                  -{formatToman(totalDiscount)}
                </dd>
              </div>}

              {appliedCoupon && <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">تخفیف کد <bdi>{appliedCoupon.code}</bdi></dt>
                <dd className="font-black text-accent">-{formatToman(appliedCoupon.discountAmount)}</dd>
              </div>}
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">هزینه بسته‌بندی</dt>
                <dd className="font-bold text-foreground">
                  {formatToman(PACKAGING_FEE)}
                </dd>
              </div>
            </dl>

            <div className="my-5 h-px bg-border" />

            <div className="rounded-xl bg-primary/10 p-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-bold text-muted-foreground">
                  مبلغ قابل پرداخت
                </span>
                <span className="text-xl font-black leading-none text-primary">
                  {formatToman(payableTotal)}
                </span>
              </div>
            </div>

            <Button
              className="mt-5 h-12 w-full text-base"
              disabled={!canProceed || isPaying || isApplyingCoupon || paymentMethod === "snapppay"}
              onClick={handlePay}
            >
              {isPaying ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <LockKeyhole className="size-4" />
              )}
              پرداخت امن با زرین‌پال
            </Button>

            {error ? (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold leading-6 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                {error}
              </div>
            ) : null}

            <div className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] font-semibold leading-5 text-muted-foreground">
              <Info className="size-4 shrink-0 text-primary" />
              در صورت انصراف از پرداخت، سفارش شما ثبت نخواهد شد.
            </div>
          </aside>
        </div>

      </main>

      {footer}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold text-muted-foreground">
              مبلغ قابل پرداخت
            </div>
            <div className="mt-1 text-lg font-black leading-none text-primary">
              {formatToman(payableTotal)}
            </div>
          </div>

          <Button
            className="h-11"
            disabled={!canProceed || isPaying || isApplyingCoupon || paymentMethod === "snapppay"}
            onClick={handlePay}
          >
            {isPaying ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <LockKeyhole className="size-4" />
            )}
            پرداخت
          </Button>
        </div>
      </div>
    </div>
  );
}
