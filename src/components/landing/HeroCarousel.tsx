"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, ScanLine, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { campaignImage } from "@/lib/campaign-image";
import Image from "next/image";
import Link from "next/link";
import { formatNumber } from "@/lib/format";
import type { BannerContent } from "@/types/site-content";

export default function HeroCarousel({ slides }: { slides: BannerContent[] }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(true);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = currentSlide % (slides.length || 1);

  const nextSlide = useCallback(
    () => setCurrentSlide((p) => (p + 1) % (slides.length || 1)),
    [slides.length],
  );
  const prevSlide = () => setCurrentSlide((p) => (p - 1 + slides.length) % (slides.length || 1));

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || hovered || focused || reducedMotion || slides.length < 2) return;
    const timer = setInterval(nextSlide, 6000);
    return () => clearInterval(timer);
  }, [paused, hovered, focused, reducedMotion, nextSlide, slides.length]);

  if (!slides.length) return null;

  return (
    <section
      dir="rtl"
      aria-roledescription="carousel"
      aria-label="بنرهای فروشگاه"
      className="shop-hero relative isolate overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onTouchStart={(event) => {
        touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={(event) => {
        if (!touchStart.current || slides.length < 2) return;
        const dx = event.changedTouches[0].clientX - touchStart.current.x;
        const dy = event.changedTouches[0].clientY - touchStart.current.y;
        touchStart.current = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          setPaused(true);
          if (dx > 0) nextSlide(); else prevSlide();
        }
      }}
    >
      <div className="shop-stage relative">
        {slides.map((slide, index) => {
          const active = index === activeIndex;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${formatNumber(index + 1)} از ${formatNumber(slides.length)}`}
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              {slide.image && (
                <Image
                  src={campaignImage(slide.image)}
                  alt=""
                  fill
                  preload={index === 0}
                  sizes="(max-width: 1280px) 100vw, 1248px"
                  className="shop-hero-image"
                  unoptimized={!slide.image.startsWith("/")}
                />
              )}
              <div className="shop-hero-scrim" />
              <div className="shop-hero-copy">
                <span className="shop-hero-label"><ScanLine size={16} /> ویترین لپ ایران {slide.badge && <> <i /> {slide.badge}</>}</span>
                {active ? <h1>{slide.title}</h1> : <h2>{slide.title}</h2>}
                <p>{slide.subtitle}</p>
                <div className="shop-hero-actions">
                  <Link href={slide.href} tabIndex={active ? 0 : -1}>{slide.cta}<ArrowLeft size={17} /></Link>
                  <Link href="/laptop-finder" tabIndex={active ? 0 : -1}>لپ‌تاپ مناسب من</Link>
                </div>
              </div>
            </div>
          );
        })}

        {slides.length > 1 && <div className="shop-hero-controls absolute z-20 flex items-center justify-between">
          <div className="flex items-center" aria-label="انتخاب اسلاید">
            <span className="shop-slide-number">{formatNumber(activeIndex + 1).padStart(2, "۰")} / {formatNumber(slides.length).padStart(2, "۰")}</span>
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => { setCurrentSlide(index); setPaused(true); }}
                aria-label={`رفتن به اسلاید ${formatNumber(index + 1)}`}
                aria-current={index === activeIndex}
                className="flex size-11 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-white"
              >
                <span className={`h-1.5 rounded-full transition-all motion-reduce:transition-none ${index === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/50"}`} />
              </button>
            ))}
          </div>
          <div className="flex items-center text-white">
            {!reducedMotion && <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "پخش خودکار اسلایدها" : "توقف پخش خودکار"} className="flex size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">{paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}</button>}
            <button type="button" onClick={() => { prevSlide(); setPaused(true); }} aria-label="اسلاید قبلی" className="flex size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white "><ChevronRight className="size-5" /></button>
            <button type="button" onClick={() => { nextSlide(); setPaused(true); }} aria-label="اسلاید بعدی" className="flex size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white "><ChevronLeft className="size-5" /></button>
          </div>
        </div>}
      </div>
    </section>
  );
}
