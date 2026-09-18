"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";

const slides = [
  {
    id: 1,
    badge: "جدید ۲۰۲۵",
    title: "جدیدترین لپ‌تاپ‌های ۲۰۲۶",
    subtitle: "عملکرد بی‌نظیر و طراحی حرفه‌ای برای کار و خلاقیت",
    cta: "مشاهده محصولات",
    href: "/category/laptops",
    image: "/images/hero/laptop-2026.png",
  },
  {
    id: 2,
    badge: "گیمینگ",
    title: "لپ‌تاپ‌های گیمینگ",
    subtitle: "قدرت واقعی را تجربه کنید؛ بهترین تجهیزات گیمینگ",
    cta: "مشاهده محصولات",
    href: "/category/gaming",
    image: "/images/hero/gaming-laptop1.png",
  },
  {
    id: 3,
    badge: "لوازم جانبی",
    title: "لوازم جانبی لپ‌تاپ",
    subtitle: "راحتی، کارایی و زیبایی با محصولات باکیفیت",
    cta: "مشاهده محصولات",
    href: "/category/accessories",
    image: "/images/hero/accessories.png",
  },
];

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextSlide = useCallback(
    () => setCurrentSlide((p) => (p + 1) % slides.length),
    [],
  );
  const prevSlide = useCallback(
    () => setCurrentSlide((p) => (p - 1 + slides.length) % slides.length),
    [],
  );

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [paused, nextSlide]);

  return (
    <section
      dir='rtl'
      aria-roledescription='carousel'
      aria-label='بنرهای فروشگاه'
      className='group relative overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl shadow-black/20'
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className='relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/8]'>
        {slides.map((slide, index) => {
          const active = index === currentSlide;

          return (
            <div
              key={slide.id}
              role='group'
              aria-roledescription='slide'
              aria-label={`${index + 1} از ${slides.length}`}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <Image
                src={slide.image}
                alt=''
                fill
                priority={index === 0}
                sizes='100vw'
                className='object-cover'
              />

              {/* Scrim: dark on the text side (right in RTL), clear on the art side */}
              <div className='absolute inset-0 bg-gradient-to-l from-black/85 via-black/45 to-transparent' />
              <div className='absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 to-transparent' />

              <div className='relative z-10 flex h-full items-center'>
                <div className='w-full max-w-xl px-6 pb-14 text-right text-white sm:px-10 lg:px-16 lg:pb-0'>
                  <span className='mb-4 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur-md'>
                    {slide.badge}
                  </span>

                  <h2 className='text-balance text-2xl font-extrabold leading-tight drop-shadow-lg sm:text-4xl lg:text-5xl'>
                    {slide.title}
                  </h2>

                  <p className='mt-3 max-w-md text-sm leading-relaxed text-white/80 drop-shadow sm:text-base'>
                    {slide.subtitle}
                  </p>

                  <Button
                    asChild
                    className='mt-7 h-12 gap-2 rounded-xl px-7 text-sm font-semibold shadow-lg shadow-black/30 transition-transform hover:-translate-y-0.5'
                  >
                    <Link href={slide.href}>
                      {slide.cta}
                      <ChevronLeft className='size-4' />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          );
        })}

        <button
          onClick={prevSlide}
          aria-label='اسلاید قبلی'
          className='absolute right-4 top-1/2 z-20 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-md transition-all hover:bg-black/55 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 sm:flex sm:opacity-0 sm:group-hover:opacity-100'
        >
          <ChevronRight className='size-5' />
        </button>

        <button
          onClick={nextSlide}
          aria-label='اسلاید بعدی'
          className='absolute left-4 top-1/2 z-20 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-md transition-all hover:bg-black/55 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 sm:flex sm:opacity-0 sm:group-hover:opacity-100'
        >
          <ChevronLeft className='size-5' />
        </button>

        <div className='absolute bottom-6 right-6 z-20 flex items-center gap-2 sm:right-10 lg:right-16'>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => setCurrentSlide(index)}
              aria-label={`رفتن به اسلاید ${index + 1}`}
              aria-current={index === currentSlide}
              className={`h-1.5 rounded-full transition-all duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                index === currentSlide
                  ? "w-8 bg-white"
                  : "w-2.5 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
