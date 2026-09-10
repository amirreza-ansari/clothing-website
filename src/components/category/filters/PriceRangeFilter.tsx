"use client";

import { useState } from "react";
import { Slider } from "radix-ui";
import { PRICE_MAX, PRICE_MIN, PRICE_STEP } from "./filter-options";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const priceFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(digit);
    if (persianIndex >= 0) return String(persianIndex);
    return String(ARABIC_DIGITS.indexOf(digit));
  });
}

function parseAmount(value: string): number | null {
  const latinDigits = toLatinDigits(value).replace(/[^0-9]/g, "");
  if (!latinDigits) return null;

  const parsed = Number(latinDigits);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatAmount(value: number): string {
  return priceFormatter.format(value);
}

function roundToStep(value: number): number {
  const offset = Math.round((value - PRICE_MIN) / PRICE_STEP) * PRICE_STEP;
  return Math.min(PRICE_MAX, Math.max(PRICE_MIN, PRICE_MIN + offset));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface PriceInputProps {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}

function PriceInput({ label, value, onCommit }: PriceInputProps) {
  function commit(event: React.FocusEvent<HTMLInputElement>) {
    const parsed = parseAmount(event.currentTarget.value);

    if (parsed === null) {
      event.currentTarget.value = formatAmount(value);
      return;
    }

    onCommit(parsed);
    event.currentTarget.value = formatAmount(parsed);
  }

  return (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        defaultValue={formatAmount(value)}
        onBlur={commit}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        className="h-10 w-full rounded-lg border border-input bg-card pl-8 pr-3 text-left text-sm font-medium tabular-nums text-foreground outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
      />
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">
        تومان
      </span>
    </label>
  );
}

interface PriceRangeFilterProps {
  min: number;
  max: number;
  onChange: (value: readonly [number, number]) => void;
}

export default function PriceRangeFilter({
  min,
  max,
  onChange,
}: PriceRangeFilterProps) {
  const [draftValue, setDraftValue] = useState<[number, number]>([min, max]);

  function commitMin(nextValue: number) {
    const rounded = roundToStep(nextValue);
    const upperBound = Math.max(PRICE_MIN, draftValue[1] - PRICE_STEP);
    const nextMin = clamp(rounded, PRICE_MIN, upperBound);
    setDraftValue([nextMin, draftValue[1]]);
    onChange([nextMin, draftValue[1]]);
  }

  function commitMax(nextValue: number) {
    const rounded = roundToStep(nextValue);
    const lowerBound = Math.min(PRICE_MAX, draftValue[0] + PRICE_STEP);
    const nextMax = clamp(rounded, lowerBound, PRICE_MAX);
    setDraftValue([draftValue[0], nextMax]);
    onChange([draftValue[0], nextMax]);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <PriceInput
          label="حداقل قیمت"
          value={draftValue[0]}
          onCommit={commitMin}
        />
        <span className="text-xs text-muted-foreground">تا</span>
        <PriceInput
          label="حداکثر قیمت"
          value={draftValue[1]}
          onCommit={commitMax}
        />
      </div>

      <div className="px-1">
        <Slider.Root
          dir="rtl"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          value={draftValue}
          minStepsBetweenThumbs={1}
          onValueChange={(value) => setDraftValue([value[0], value[1]])}
          onValueCommit={(value) => {
            const nextValue: [number, number] = [
              roundToStep(value[0]),
              roundToStep(value[1]),
            ];
            setDraftValue(nextValue);
            onChange(nextValue);
          }}
          className="relative flex w-full touch-none select-none items-center"
        >
          <Slider.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-muted">
            <Slider.Range className="absolute h-full bg-primary" />
          </Slider.Track>
          <Slider.Thumb
            aria-label="حداقل قیمت"
            className="block size-5 rounded-full border-2 border-primary bg-card shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Slider.Thumb
            aria-label="حداکثر قیمت"
            className="block size-5 rounded-full border-2 border-primary bg-card shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Slider.Root>
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{formatAmount(PRICE_MIN)} تومان</span>
        <span>{formatAmount(PRICE_MAX)} تومان</span>
      </div>
    </div>
  );
}
