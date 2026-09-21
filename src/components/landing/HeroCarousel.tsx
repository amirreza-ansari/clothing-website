"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { formatNumber } from "@/lib/format";
import type { BannerContent } from "@/types/site-content";

export default function HeroCarousel({ slides }: { slides: BannerContent[] }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [paused, setPaused] = useState(false);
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
      className="group relative isolate overflow-hidden rounded-xl bg-neutral-950 sm:rounded-2xl"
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
      <div className="relative h-[clamp(200px,52vw,300px)] sm:aspect-[5/2] sm:h-auto lg:aspect-[3/1]">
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
                  src={slide.image}
                  alt=""
                  fill
                  preload={index === 0}
                  sizes="(max-width: 1280px) 100vw, 1248px"
                  className="object-cover object-left"
                  unoptimized
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-l from-black/85 via-black/35 to-transparent" />
              <div className="relative z-10 flex h-full items-center pb-8 sm:pb-10">
                <div className="w-[62%] px-4 text-right text-white sm:w-3/5 sm:px-10 lg:px-16">
                  {slide.badge && <span className="mb-2 inline-flex rounded-full border border-white/20 bg-black/20 px-2 py-0.5 text-[10px] font-medium sm:mb-3 sm:px-3 sm:py-1 sm:text-xs">{slide.badge}</span>}
                  <h2 className="line-clamp-2 text-balance text-base font-extrabold leading-snug drop-shadow sm:line-clamp-none sm:text-3xl lg:text-4xl">{slide.title}</h2>
                  <p className="mt-1.5 line-clamp-1 text-[11px] leading-5 sm:line-clamp-2 text-white/85 sm:mt-3 sm:text-sm sm:leading-6 lg:text-base">{slide.subtitle}</p>
                  <Button asChild className="mt-3 h-11 gap-1 rounded-lg px-3 text-xs font-semibold sm:mt-5 sm:gap-2 sm:rounded-xl sm:px-6 sm:text-sm">
                    <Link href={slide.href} tabIndex={active ? 0 : -1}>
                      {slide.cta}<ChevronLeft className="size-3.5 sm:size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}

        {slides.length > 1 && <div className="absolute inset-x-3 bottom-0 z-20 flex items-center justify-between sm:inset-x-8 sm:bottom-2 lg:inset-x-14">
          <div className="flex items-center" aria-label="انتخاب اسلاید">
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
            <button type="button" onClick={() => { prevSlide(); setPaused(true); }} aria-label="اسلاید قبلی" className="hidden size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:flex"><ChevronRight className="size-5" /></button>
            <button type="button" onClick={() => { nextSlide(); setPaused(true); }} aria-label="اسلاید بعدی" className="hidden size-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white sm:flex"><ChevronLeft className="size-5" /></button>
          </div>
        </div>}
      </div>
    </section>
  );
}
