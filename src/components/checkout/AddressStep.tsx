"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import {
  Check,
  CirclePlus,
  LoaderCircle,
  MapPin,
  PencilLine,
  UserRound,
} from "lucide-react";
import { saveAddressAction } from "@/app/checkout/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  IRANIAN_MOBILE_REGEX,
  POSTAL_CODE_REGEX,
  formatPostalCode,
  normalizeMobileNumber,
  normalizePostalCode,
  type AddressDraft,
} from "@/lib/address";
import { cn } from "@/lib/utils";
import { useCheckoutStore } from "@/store/useCheckoutStore";
import type { AuthUser, UserAddress } from "@/types/user";

function useClientReady(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

function AddressCard({
  address,
  isSelected,
  onSelect,
}: {
  address: UserAddress;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={cn(
        "relative flex w-full items-start gap-3 rounded-2xl border p-4 text-right transition-colors",
        isSelected
          ? "border-blue-600 bg-blue-50"
          : "border-border bg-card hover:border-blue-300",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          isSelected ? "bg-blue-600 text-white" : "bg-muted text-blue-600",
        )}
      >
        <MapPin className="size-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className="font-black text-foreground">{address.receiverName}</span>
          {isSelected ? (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
              <Check className="size-3.5" />
            </span>
          ) : null}
        </span>
        <span className="mt-2 block text-sm leading-7 text-muted-foreground">
          {address.address}
        </span>
        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted-foreground">
          <span>{address.city}</span>
          <span dir="ltr">{formatPostalCode(address.postalCode)}</span>
          <span dir="ltr">{formatPostalCode(address.receiverPhone)}</span>
        </span>
      </span>
    </button>
  );
}

function AddressForm({
  pending,
  error,
  canCancel,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  error: string | null;
  canCancel: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-border bg-muted/40 p-4 text-right"
    >
      <div className="flex items-center gap-2">
        <UserRound className="size-5 text-blue-600" />
        <h3 className="font-black text-foreground">افزودن آدرس جدید</h3>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="receiverName">نام گیرنده</Label>
          <Input
            id="receiverName"
            name="receiverName"
            type="text"
            autoComplete="name"
            placeholder="مثلاً امیر انصاری"
            minLength={2}
            maxLength={50}
            className="rounded-xl"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="receiverPhone">شماره موبایل گیرنده</Label>
          <Input
            id="receiverPhone"
            name="receiverPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            maxLength={14}
            className="rounded-xl text-left"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="city">شهر</Label>
          <Input
            id="city"
            name="city"
            type="text"
            autoComplete="address-level2"
            placeholder="مثلاً تهران"
            className="rounded-xl"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="postalCode">کد پستی</Label>
          <Input
            id="postalCode"
            name="postalCode"
            type="text"
            inputMode="numeric"
            dir="ltr"
            placeholder="۱۲۳۴۵۶۷۸۹۰"
            maxLength={10}
            className="rounded-xl text-left"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">آدرس کامل</Label>
        <textarea
          id="address"
          name="address"
          rows={3}
          minLength={10}
          placeholder="استان، شهر، خیابان، کوچه، پلاک و واحد"
          className="w-full min-w-0 resize-none rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive"
          required
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold leading-6 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button
          type="submit"
          className="h-12 flex-1 bg-blue-600 hover:bg-blue-700"
          disabled={pending}
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <CirclePlus className="size-4" />
          )}
          {pending ? "در حال ذخیره..." : "ذخیره آدرس"}
        </Button>

        {canCancel ? (
          <Button
            type="button"
            variant="outline"
            className="h-12 sm:w-36"
            onClick={onCancel}
            disabled={pending}
          >
            انصراف
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export default function AddressStep({
  user,
  initialAddresses,
}: {
  user: AuthUser | null;
  initialAddresses: UserAddress[];
}) {
  const isClientReady = useClientReady();
  const persistedAddress = useCheckoutStore((state) => state.selectedAddress);
  const setSelectedAddress = useCheckoutStore(
    (state) => state.setSelectedAddress,
  );
  const [addresses, setAddresses] = useState<UserAddress[]>(initialAddresses);
  const [isAdding, setIsAdding] = useState(initialAddresses.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selectedAddress = isClientReady ? persistedAddress : null;

  function chooseAddress(address: UserAddress) {
    setSelectedAddress(address);
    setIsAdding(false);
  }

  function addAddress(address: UserAddress) {
    setAddresses((current) =>
      current.some((item) => item._id === address._id)
        ? current
        : [...current, address],
    );
    setSelectedAddress(address);
    setIsAdding(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) return;

    setError(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const receiverName = String(formData.get("receiverName") ?? "").trim();
    const receiverPhone = normalizeMobileNumber(
      String(formData.get("receiverPhone") ?? ""),
    );
    const city = String(formData.get("city") ?? "").trim();
    const postalCode = normalizePostalCode(String(formData.get("postalCode") ?? ""));
    const address = String(formData.get("address") ?? "").trim();

    if (receiverName.length < 2 || receiverName.length > 50) {
      setError("نام گیرنده باید بین ۲ تا ۵۰ کاراکتر باشد.");
      return;
    }

    if (!IRANIAN_MOBILE_REGEX.test(receiverPhone)) {
      setError("شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹");
      return;
    }

    if (!city) {
      setError("نام شهر را وارد کنید.");
      return;
    }

    if (!POSTAL_CODE_REGEX.test(postalCode)) {
      setError("کد پستی باید دقیقاً ۱۰ رقم باشد.");
      return;
    }

    if (address.length < 10) {
      setError("آدرس کامل باید حداقل ۱۰ کاراکتر باشد.");
      return;
    }

    const draft: AddressDraft = {
      receiverName,
      receiverPhone,
      city,
      postalCode,
      address,
    };

    if (user) {
      startTransition(async () => {
        const result = await saveAddressAction(draft);

        if (result.error || !result.address) {
          setError(result.error ?? "ذخیره آدرس انجام نشد. لطفاً دوباره تلاش کنید.");
          return;
        }

        form.reset();
        addAddress(result.address);
      });
      return;
    }

    addAddress({
      _id: `guest-${Date.now()}`,
      ...draft,
    });
    form.reset();
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <MapPin className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-black text-foreground">آدرس ارسال</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              آدرس گیرنده سفارش را انتخاب کنید.
            </p>
          </div>
        </div>

        {!isAdding && addresses.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            className="shrink-0 text-sm font-bold text-blue-600 hover:bg-blue-50 hover:text-blue-700"
            onClick={() => {
              setError(null);
              setIsAdding(true);
            }}
          >
            <PencilLine className="size-4" />
            آدرس جدید
          </Button>
        ) : null}
      </div>

      <div className="mt-5 space-y-3">
        {addresses.map((address) => (
          <AddressCard
            key={address._id}
            address={address}
            isSelected={selectedAddress?._id === address._id}
            onSelect={() => chooseAddress(address)}
          />
        ))}
      </div>

      {isAdding || addresses.length === 0 ? (
        <div className="mt-4">
          <AddressForm
            pending={pending}
            error={error}
            canCancel={addresses.length > 0}
            onSubmit={handleSubmit}
            onCancel={() => {
              setError(null);
              setIsAdding(false);
            }}
          />
        </div>
      ) : null}

      {!isAdding && addresses.length > 0 && !selectedAddress ? (
        <p className="mt-3 text-xs font-bold leading-6 text-muted-foreground">
          برای ادامه، یکی از آدرس‌های بالا را انتخاب کنید.
        </p>
      ) : null}
    </section>
  );
}
