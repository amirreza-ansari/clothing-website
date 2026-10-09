import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";

const authCopy = {
  login: {
    imageTitle: "خرید هوشمند، با یک حساب کاربری ساده.",
    imageDescription:
      "به حساب خود وارد شوید و سفارش‌ها، آدرس‌ها و خریدهای خود را راحت‌تر مدیریت کنید.",
    formTitle: "خوش برگشتید!",
    formDescription:
      "شماره موبایل خود را وارد کنید تا کد ورود برایتان پیامک شود.",
  },
  signup: {
    imageTitle: "به خانواده لپ ایران بپیوندید.",
    imageDescription:
      "با چند ثانیه ثبت‌نام، خرید سریع‌تر و پیگیری راحت‌تر سفارش‌ها را تجربه کنید.",
    formTitle: "ساخت حساب کاربری",
    formDescription:
      "ثبت‌نام جداگانه لازم نیست؛ با شماره موبایل خود وارد شوید.",
  },
};

export function AuthShell({
  mode,
  children,
}: {
  mode: "login" | "signup";
  children: React.ReactNode;
}) {
  const copy = authCopy[mode];

  return (
    <main
      dir="ltr"
      className="min-h-screen bg-background lg:grid lg:grid-cols-2"
    >
      <section className="relative hidden min-h-screen overflow-hidden bg-primary lg:block">
        <Image
          src="/images/login-page-image.png"
          alt="تصویر لپ‌تاپ و خرید آنلاین"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081426]/95 via-[#0b1c33]/55 to-primary/20" />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-transparent" />

        <div dir="rtl" className="relative z-10 flex h-full flex-col justify-between p-10 text-right xl:p-14">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-3 text-white"
          >
            <BrandLogo inverse tagline="انتخاب هوشمند، خرید آسان" />
          </Link>

          <div className="max-w-xl">
            <p className="text-sm font-bold text-white/70">
              فروشگاه تخصصی لپ‌تاپ و لوازم جانبی
            </p>
            <h2 className="mt-3 text-3xl font-black leading-[1.35] text-white xl:text-4xl">
              {copy.imageTitle}
            </h2>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/75">
              {copy.imageDescription}
            </p>
          </div>
        </div>
      </section>

      <section
        dir="rtl"
        className="flex min-h-svh items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--muted)_0%,_transparent_65%)] px-4 py-8 sm:px-8"
      >
        <div className="w-full max-w-md">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-foreground"
            >
              <BrandLogo />
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
            >
              بازگشت به فروشگاه
              <ArrowLeft className="size-4" />
            </Link>
          </div>

          <div className="rounded-[1.75rem] border border-border/70 bg-card p-5 shadow-card sm:p-8">
            {children}
          </div>
        </div>
      </section>
    </main>
  );
}
