/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
import { brandLabels } from "@/lib/brand-labels";
import type { Metadata } from "next";
import Link from "next/link";
import ContentPage from "@/components/content/ContentPage";
import { getSiteContent } from "@/lib/site-content";
export const metadata: Metadata = {
  title: "برندها | لامرد لپ‌تاپ",
  description: "مرور برندهای لپ‌تاپ و مشاهده محصولات هر برند در فروشگاه.",
};
export default async function BrandsPage() {
  const { brands } = await getSiteContent();
  return (
    <ContentPage
      title="برندهای فروشگاه"
      description="برند موردنظر خود را انتخاب کنید تا محصولات، قیمت‌ها و موجودی آن را ببینید."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((brand, i) => (
          <Link
            key={i}
            href={brand.href}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary"
          >
            {brand.image && (
              <img
                src={brand.image}
                alt=""
                className="size-14 object-contain"
              />
            )}
            <div>
              <h2 className="text-xl font-bold">
                {brandLabels[brand.name] ?? brand.name}
              </h2>
              <p className="mt-3 text-sm text-primary">مشاهده محصولات</p>
            </div>
          </Link>
        ))}
      </div>
    </ContentPage>
  );
}
