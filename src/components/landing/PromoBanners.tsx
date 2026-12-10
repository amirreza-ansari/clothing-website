import { campaignImage } from "@/lib/campaign-image";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import type { BannerContent } from "@/types/site-content";
export default function PromoBanners({
  banners,
}: {
  banners: BannerContent[];
}) {
  if (!banners.length) return null;
  return (
    <section dir="rtl" aria-label="مجموعه‌های فروشگاه" className="shop-promos">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {banners.map((banner, idx) => (
          <Link
            key={idx}
            href={banner.href}
            className="group relative flex min-h-40 items-end sm:aspect-[21/9] sm:min-h-0 sm:items-center overflow-hidden rounded-xl bg-neutral-900 sm:rounded-2xl transition-all duration-500 hover:shadow-2xl hover:shadow-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:aspect-[21/9]"
          >
            {banner.image && (
              <Image
                src={campaignImage(banner.image)}
                unoptimized={!banner.image.startsWith("/")}
                alt=""
                fill
                sizes="(max-width: 1280px) 50vw, 616px"
                className="object-cover object-left transition-transform duration-700 ease-out motion-safe:group-hover:scale-105"
              />
            )}

            {/* تیرگی جهت‌دار: سمت راست برای متن، سمت چپ برای تصویر */}
            <div
              className={`absolute inset-0 bg-gradient-to-l ${idx % 2 === 0 ? "from-orange-950/75 via-red-950/35 to-transparent" : "from-blue-950/75 via-blue-950/35 to-transparent"}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

            <div className="relative z-10 w-full p-3 text-right text-white sm:max-w-[70%] sm:p-6 lg:p-8">
              <h3 className="mb-1 text-sm font-extrabold leading-6 drop-shadow sm:text-2xl">
                {banner.title}
              </h3>
              <p className="mb-2 text-[10px] leading-5 text-white/85 sm:mb-4 sm:text-sm">
                {banner.subtitle}
              </p>
              <span className="inline-flex items-center min-h-8 gap-1 text-[10px] sm:min-h-10 sm:gap-2 sm:rounded-full sm:border sm:border-white/25 sm:bg-white/15 sm:px-4 sm:py-2 sm:text-xs font-medium backdrop-blur-md transition-all group-hover:gap-3 group-hover:bg-white/30">
                {banner.cta}
                <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
