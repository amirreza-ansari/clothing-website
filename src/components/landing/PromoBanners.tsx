"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

const banners = [
  {
    title: "لپ‌تاپ‌های گیمینگ",
    subtitle: "قدرت واقعی را تجربه کنید",
    cta: "مشاهده محصولات",
    href: "/category/laptop-gaming",
    image: "/images/promo/gaming.png",
    gradient: "from-orange-600/90 via-red-600/70 to-red-900/40",
  },
  {
    title: "لوازم جانبی لپ‌تاپ",
    subtitle: "راحتی، کارایی و زیبایی",
    cta: "مشاهده محصولات",
    href: "/category/accessories",
    image: "/images/promo/accessories.png",
    gradient: "from-cyan-500/90 via-blue-600/70 to-blue-900/40",
  },
];

export default function PromoBanners() {
  return (
    <section dir='rtl' className='my-12'>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {banners.map((banner, idx) => (
          <Link
            key={idx}
            href={banner.href}
            className='group relative flex aspect-[16/9] items-center overflow-hidden rounded-2xl bg-neutral-900 shadow-lg shadow-black/10 transition-all duration-500 hover:shadow-2xl hover:shadow-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:aspect-[21/9]'
          >
            {banner.image && (
              <Image
                src={banner.image}
                alt=''
                fill
                sizes='(max-width: 1024px) 100vw, 50vw'
                className='object-cover transition-transform duration-700 ease-out group-hover:scale-105'
              />
            )}

            {/* تیرگی جهت‌دار: سمت راست برای متن، سمت چپ برای تصویر */}
            <div
              className={`absolute inset-0 bg-gradient-to-l ${banner.gradient}`}
            />
            <div className='absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent' />

            <div className='relative z-10 max-w-[70%] p-8 text-right text-white sm:max-w-md sm:p-10'>
              <h3 className='mb-2 text-2xl font-extrabold leading-tight drop-shadow-lg sm:text-3xl'>
                {banner.title}
              </h3>
              <p className='mb-6 text-base text-white/90 drop-shadow sm:text-lg'>
                {banner.subtitle}
              </p>
              <span className='inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-5 py-2 text-sm font-medium backdrop-blur-md transition-all group-hover:gap-3 group-hover:bg-white/30'>
                {banner.cta}
                <ChevronLeft className='size-4 transition-transform group-hover:-translate-x-0.5' />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
