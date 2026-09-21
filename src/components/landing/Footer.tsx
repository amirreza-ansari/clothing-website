import Link from "next/link";
import { Mail, Phone, MapPin, ArrowUpLeft } from "lucide-react";
import { getSiteContent } from "@/lib/site-content";
import BrandLogo from "@/components/brand/BrandLogo";
export default async function Footer() {
  const content = await getSiteContent();
  return (
    <footer className="relative mt-8 border-t sm:mt-12 border-border/70 bg-card before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-l before:from-transparent before:via-primary/40 before:to-transparent">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 sm:gap-8 sm:py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Link
            href="/"
            className="mb-3 inline-flex max-w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <BrandLogo name={content.storeName} />
          </Link>
          <p className="text-xs leading-7 sm:text-sm sm:leading-8 text-muted-foreground">
            {content.description}
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold sm:text-base">دسترسی سریع</h2>
          <nav
            aria-label="پیوندهای پایین صفحه"
            className="grid grid-cols-2 gap-x-3 gap-y-1"
          >
            {content.navigation.map((link, index) => (
              <Link
                key={index}
                href={link.href}
                className="flex min-h-10 items-center gap-1 text-xs sm:text-sm text-muted-foreground hover:text-primary"
              >
                {link.label}
                <ArrowUpLeft className="size-3" />
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-bold sm:text-base">ارتباط با فروشگاه</h2>
          <div className="space-y-3 text-xs sm:text-sm text-muted-foreground">
            {content.phone && (
              <a
                href={`tel:${content.phone}`}
                className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]"
              >
                <Phone className="size-4" />
                <bdi>{content.phone}</bdi>
              </a>
            )}
            {content.email && (
              <a
                href={`mailto:${content.email}`}
                className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]"
              >
                <Mail className="size-4" />
                <bdi>{content.email}</bdi>
              </a>
            )}
            {content.address && (
              <p className="flex items-start gap-2 leading-7">
                <MapPin className="mt-1 size-4 shrink-0" />
                {content.address}
              </p>
            )}
            <Link href="/support" className="inline-block text-primary">
              پشتیبانی و پرسش‌های متداول
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
        ©{" "}
        {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(
          new Date(),
        )}{" "}
        تمامی حقوق برای {content.storeName} محفوظ است.
      </div>
    </footer>
  );
}
