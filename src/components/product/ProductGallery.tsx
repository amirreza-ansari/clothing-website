"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: string[];
  name: string;
  brand: string;
}

function createPlaceholder(brand: string, index: number): string {
  const palettes = [
    { bg: "#101827", glow: "#0066ff", accent: "#0066ff", screen: "#0e2a52" },
    { bg: "#18181b", glow: "#7c3aed", accent: "#8b5cf6", screen: "#231b4d" },
    { bg: "#0f172a", glow: "#0ea5e9", accent: "#38bdf8", screen: "#0c4a6e" },
    { bg: "#111827", glow: "#ff6b00", accent: "#ff6b00", screen: "#4c1d13" },
  ];
  const palette = palettes[index % palettes.length];

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palette.bg}" />
          <stop offset="100%" stop-color="#05070c" />
        </linearGradient>
        <radialGradient id="glow" cx="0" cy="0" r="1">
          <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.45" />
          <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palette.screen}" />
          <stop offset="100%" stop-color="#05070c" />
        </linearGradient>
      </defs>
      <rect width="1200" height="900" fill="url(#bg)" />
      <circle cx="930" cy="160" r="360" fill="url(#glow)" />
      <circle cx="150" cy="790" r="280" fill="url(#glow)" />
      <text x="72" y="96" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="42" font-weight="800" letter-spacing="10">${brand}</text>
      <rect x="120" y="170" width="960" height="580" rx="34" fill="#0b1220" stroke="#334155" stroke-width="4" />
      <rect x="150" y="204" width="900" height="430" rx="22" fill="url(#screen)" stroke="#475569" stroke-width="2" />
      <text x="600" y="390" text-anchor="middle" fill="#f8fafc" font-family="Arial, sans-serif" font-size="74" font-weight="800" letter-spacing="4">TUF GAMING</text>
      <text x="600" y="470" text-anchor="middle" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="40" font-weight="700" letter-spacing="6">F15 FX507</text>
      <rect x="120" y="650" width="960" height="38" rx="19" fill="#334155" />
      <rect x="400" y="706" width="400" height="26" rx="13" fill="#1f2937" />
      <rect x="128" y="398" width="12" height="88" rx="6" fill="${palette.accent}" />
      <rect x="1060" y="398" width="12" height="88" rx="6" fill="${palette.accent}" />
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export default function ProductGallery({ images, name, brand }: ProductGalleryProps) {
  const placeholders = useMemo(
    () => Array.from({ length: 4 }, (_, index) => createPlaceholder(brand, index)),
    [brand],
  );
  const galleryImages = useMemo(
    () => (images.length > 0 ? images : placeholders),
    [images, placeholders],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [failedIndexes, setFailedIndexes] = useState<number[]>([]);
  const currentIndex =
    galleryImages.length > 0 ? Math.min(activeIndex, galleryImages.length - 1) : 0;

  const getSrc = (index: number) => {
    if (failedIndexes.includes(index)) {
      return placeholders[index % placeholders.length];
    }

    return galleryImages[index] ?? placeholders[index % placeholders.length];
  };

  const goTo = (index: number) => {
    setIsZoomed(false);
    setActiveIndex(index);
  };

  const goPrevious = () => {
    setIsZoomed(false);
    setActiveIndex(currentIndex === 0 ? galleryImages.length - 1 : currentIndex - 1);
  };

  const goNext = () => {
    setIsZoomed(false);
    setActiveIndex(currentIndex === galleryImages.length - 1 ? 0 : currentIndex + 1);
  };

  const thumbnailCount = images.length > 0 ? images.length : placeholders.length;

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <img
          src={getSrc(currentIndex)}
          alt={name}
          className={cn(
            "h-full w-full object-cover transition-transform duration-300 ease-out",
            isZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in",
          )}
          onClick={() => setIsZoomed((current) => !current)}
          onError={() => {
            setFailedIndexes((current) =>
              current.includes(currentIndex) ? current : [...current, currentIndex],
            );
          }}
        />

        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
          <ZoomIn className="size-3.5" />
          برای بزرگنمایی کلیک کنید
        </div>

        <button
          type="button"
          onClick={goPrevious}
          aria-label="تصویر قبلی"
          className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card hover:text-primary"
        >
          <ChevronRight className="size-5" />
        </button>

        <button
          type="button"
          onClick={goNext}
          aria-label="تصویر بعدی"
          className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card hover:text-primary"
        >
          <ChevronLeft className="size-5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-3">
        {Array.from({ length: thumbnailCount }, (_, index) => {
          const isActive = index === currentIndex;

          return (
            <button
              key={index}
              type="button"
              onClick={() => goTo(index)}
              className={cn(
                "aspect-[4/3] overflow-hidden rounded-xl border-2 bg-muted transition-colors",
                isActive
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50",
              )}
              aria-label={`تصویر ${index + 1}`}
            >
              <img
                src={getSrc(index)}
                alt=""
                className="h-full w-full object-cover"
                onError={() => {
                  setFailedIndexes((current) =>
                    current.includes(index) ? current : [...current, index],
                  );
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
