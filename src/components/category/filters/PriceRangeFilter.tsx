"use client";

import { useState } from "react";
import { Slider } from "radix-ui";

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

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface PriceInputProps {
  label: string;
  value: number;
  onCommit: (value: number) => number;
}

function PriceInput({ label, value, onCommit }: PriceInputProps) {
  function commit(event: React.FocusEvent<HTMLInputElement>) {
    const parsed = parseAmount(event.currentTarget.value);

    if (parsed === null) {
      event.currentTarget.value = formatAmount(value);
      return;
    }

    event.currentTarget.value = formatAmount(onCommit(parsed));
  }

  return (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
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
  lowerBound: number;
  upperBound: number;
  onChange: (value: readonly [number, number]) => void;
}

export default function PriceRangeFilter({
  min,
  max,
  onChange,
  lowerBound,
  upperBound,
}: PriceRangeFilterProps) {
  const rangeMin = Math.min(lowerBound, min);
  const rangeMax = Math.max(upperBound, max, rangeMin + 1);
  const [draftValue, setDraftValue] = useState<[number, number]>([min, max]);

  function commitMin(nextValue: number) {
    const rounded = Math.round(nextValue);
    const upperBound = Math.max(rangeMin, draftValue[1]);
    const nextMin = clamp(rounded, rangeMin, upperBound);
    setDraftValue([nextMin, draftValue[1]]);
    onChange([nextMin, draftValue[1]]);
    return nextMin;
  }

  function commitMax(nextValue: number) {
    const rounded = Math.round(nextValue);
    const lowerBound = Math.min(rangeMax, draftValue[0]);
    const nextMax = clamp(rounded, lowerBound, rangeMax);
    setDraftValue([draftValue[0], nextMax]);
    onChange([draftValue[0], nextMax]);
    return nextMax;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <PriceInput
          key={`min-${draftValue[0]}`}
          label="حداقل قیمت"
          value={draftValue[0]}
          onCommit={commitMin}
        />
        <span className="text-xs text-muted-foreground">تا</span>
        <PriceInput
          key={`max-${draftValue[1]}`}
          label="حداکثر قیمت"
          value={draftValue[1]}
          onCommit={commitMax}
        />
      </div>

      <div className="px-1">
        <Slider.Root
          dir="rtl"
          min={rangeMin}
          max={rangeMax}
          step={1}
          value={draftValue}
          minStepsBetweenThumbs={0}
          onValueChange={(value) => setDraftValue([value[0], value[1]])}
          onValueCommit={(value) => {
            const nextValue: [number, number] = [
              Math.round(value[0]),
              Math.round(value[1]),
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
        <span>{formatAmount(lowerBound)} تومان</span>
        <span>{formatAmount(upperBound)} تومان</span>
      </div>
    </div>
  );
}
