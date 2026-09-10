"use client";

import { ChevronLeft } from "lucide-react";

const banners = [
  {
    title: "لپ‌تاپ‌های گیمینگ",
    subtitle: "قدرت واقعی را تجربه کنید",
    cta: "مشاهده محصولات",
    href: "/category/gaming",
    gradient: "from-orange-600 to-red-600",
  },
  {
    title: "لوازم جانبی لپ‌تاپ",
    subtitle: "راحتی، کارایی و زیبایی",
    cta: "مشاهده محصولات",
    href: "/category/accessories",
    gradient: "from-cyan-500 to-blue-600",
  },
];

export default function PromoBanners() {
  return (
    <section className="my-12">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {banners.map((banner, idx) => (
          <a
            key={idx}
            href={banner.href}
            className="group relative overflow-hidden rounded-2xl p-8 transition-all hover:scale-[1.02]"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${banner.gradient}`} />
            
            <div className="relative z-10 text-white">
              <h3 className="mb-2 text-3xl font-extrabold">{banner.title}</h3>
              <p className="mb-6 text-lg text-white/90">{banner.subtitle}</p>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-5 py-2 text-sm font-medium backdrop-blur-sm transition-all group-hover:bg-white/30">
                {banner.cta}
                <ChevronLeft className="size-4" />
              </span>
            </div>

            <div className="absolute left-0 top-0 h-full w-1/2 opacity-20">
              <div className="relative h-full">
                <div className="absolute inset-0 rounded-full bg-white/10 blur-3xl" />
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
