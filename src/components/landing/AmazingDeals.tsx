"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Flame } from "lucide-react";
import ProductCard from "./ProductCard";
import { formatNumber } from "@/lib/format";

interface Product {
  _id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  stock: number;
  images: string[];
  specs: {
    cpu: string;
    gpu: string;
    ram: number;
    storage: string;
    screenSize: number;
  };
  warranty: string;
  badges: string[];
  rating: number;
  isFavorite?: boolean;
}

export default function AmazingDeals() {
  const [products, setProducts] = useState<Product[]>([]);
  const [timeLeft, setTimeLeft] = useState({
    days: 2,
    hours: 14,
    minutes: 35,
    seconds: 42,
  });

  useEffect(() => {
    fetch("/api/products/featured?section=deals&limit=4")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Deals request failed with status ${res.status}`);
        }
        return res.json();
      })
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        let { days, hours, minutes, seconds } = prev;
        
        seconds--;
        if (seconds < 0) {
          seconds = 59;
          minutes--;
        }
        if (minutes < 0) {
          minutes = 59;
          hours--;
        }
        if (hours < 0) {
          hours = 23;
          days--;
        }
        if (days < 0) {
          days = 0;
          hours = 0;
          minutes = 0;
          seconds = 0;
        }
        
        return { days, hours, minutes, seconds };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <section className="my-12 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d1b3d] to-[#0d1117] p-6 sm:p-8">
      <div className="mb-8 flex flex-col items-center justify-between gap-6 lg:flex-row">
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-accent">
            <Flame className="size-8 text-accent-foreground" />
          </div>
          <div className="text-white">
            <h2 className="text-2xl font-extrabold sm:text-3xl">تخفیف‌های شگفت‌انگیز</h2>
            <p className="text-sm text-white/70">فقط برای مدت محدود</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {[
            { value: timeLeft.days, label: "روز" },
            { value: timeLeft.hours, label: "ساعت" },
            { value: timeLeft.minutes, label: "دقیقه" },
            { value: timeLeft.seconds, label: "ثانیه" },
          ].map((item, idx) => (
            <div key={idx} className="flex flex-col items-center">
              <div className="flex size-14 items-center justify-center rounded-lg bg-primary text-xl font-extrabold text-primary-foreground sm:size-16 sm:text-2xl">
                {formatNumber(item.value)}
              </div>
              <span className="mt-1 text-xs text-white/70">{item.label}</span>
            </div>
          ))}
        </div>

        <a
          href="/deals"
          className="hidden items-center gap-2 text-sm font-medium text-white hover:underline lg:flex"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>

      <div className="mt-6 text-center lg:hidden">
        <a
          href="/deals"
          className="inline-flex items-center gap-2 text-sm font-medium text-white hover:underline"
        >
          مشاهده همه
          <ChevronLeft className="size-4" />
        </a>
      </div>
    </section>
  );
}
