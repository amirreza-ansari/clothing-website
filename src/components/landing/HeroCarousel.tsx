"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const slides = [
  {
    id: 1,
    title: "جدیدترین لپ‌تاپ‌های 2025",
    subtitle: "عملکرد لاکچری، طراحی حرفه‌ای با بهترین انتخاب حرفه‌ای",
    cta: "مشاهده محصولات",
    gradient: "from-blue-600 via-blue-500 to-cyan-500",
    image: "/images/hero/laptop-2025.png",
  },
  {
    id: 2,
    title: "لپ‌تاپ‌های گیمینگ",
    subtitle: "قدرت واقعی را تجربه کنید. بهترین تجهیزات گیمینگ",
    cta: "مشاهده محصولات",
    gradient: "from-orange-600 via-red-500 to-pink-500",
    image: "/images/hero/gaming-laptop.png",
  },
  {
    id: 3,
    title: "لوازم جانبی لپ‌تاپ",
    subtitle: "راحتی، کارایی و زیبایی با محصولات باکیفیت",
    cta: "مشاهده محصولات",
    gradient: "from-cyan-500 via-blue-500 to-indigo-600",
    image: "/images/hero/accessories.png",
  },
];

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/80">
      <div className="relative h-[400px] sm:h-[500px]">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ${
              index === currentSlide ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${slide.gradient}`} />
            
            <div className="relative z-10 flex h-full items-center px-8 sm:px-16">
              <div className="max-w-2xl text-white">
                <h2 className="mb-4 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
                  {slide.title}
                </h2>
                <p className="mb-8 text-lg sm:text-xl text-white/90">
                  {slide.subtitle}
                </p>
                <Button variant="accent" className="h-12 gap-2 px-8 text-base">
                  {slide.cta}
                  <ChevronLeft className="size-5" />
                </Button>
              </div>

              <div className="absolute left-8 sm:left-16 bottom-8 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 opacity-30 sm:opacity-100">
                <div className="relative h-64 w-96 sm:h-96 sm:w-[600px]">
                  <div className="absolute inset-0 rounded-2xl bg-white/10 backdrop-blur-sm" />
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={prevSlide}
          className="absolute right-4 top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-all hover:bg-white/30"
          aria-label="اسلاید قبلی"
        >
          <ChevronRight className="size-6" />
        </button>

        <button
          onClick={nextSlide}
          className="absolute left-4 top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-all hover:bg-white/30"
          aria-label="اسلاید بعدی"
        >
          <ChevronLeft className="size-6" />
        </button>

        <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide ? "w-8 bg-white" : "w-2 bg-white/50"
              }`}
              aria-label={`برو به اسلاید ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
