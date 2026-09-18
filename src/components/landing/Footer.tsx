import Link from "next/link";
import { Mail, Phone, MapPin, Laptop, ArrowUpLeft } from "lucide-react";
import { getSiteContent } from "@/lib/site-content";
export default async function Footer() {
  const content = await getSiteContent();
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Link
            href="/"
            className="mb-4 flex items-center gap-3 text-lg font-extrabold"
          >
            <span className="rounded-xl bg-primary p-2 text-white">
              <Laptop className="size-6" />
            </span>
            {content.storeName}
          </Link>
          <p className="text-sm leading-8 text-muted-foreground">
            {content.description}
          </p>
        </div>
        <div>
          <h2 className="mb-4 font-bold">دسترسی سریع</h2>
          <nav
            aria-label="پیوندهای پایین صفحه"
            className="grid grid-cols-2 gap-3"
          >
            {content.navigation.map((link, index) => (
              <Link
                key={index}
                href={link.href}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
              >
                {link.label}
                <ArrowUpLeft className="size-3" />
              </Link>
            ))}
          </nav>
        </div>
        <div>
          <h2 className="mb-4 font-bold">ارتباط با فروشگاه</h2>
          <div className="space-y-3 text-sm text-muted-foreground">
            {content.phone && (
              <a
                href={`tel:${content.phone}`}
                className="flex items-center gap-2"
              >
                <Phone className="size-4" />
                <bdi>{content.phone}</bdi>
              </a>
            )}
            {content.email && (
              <a
                href={`mailto:${content.email}`}
                className="flex items-center gap-2"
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
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        ©{" "}
        {new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(
          new Date(),
        )}{" "}
        تمامی حقوق برای {content.storeName} محفوظ است.
      </div>
    </footer>
  );
}
