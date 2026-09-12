import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Laptop } from "lucide-react";

const authCopy = {
  login: {
    imageTitle: "خرید هوشمند، با یک حساب کاربری ساده.",
    imageDescription:
      "به حساب خود وارد شوید و سفارش‌ها، آدرس‌ها و خریدهای خود را راحت‌تر مدیریت کنید.",
    formTitle: "خوش برگشتید!",
    formDescription:
      "شماره موبایل و رمز عبور خود را وارد کنید تا وارد حساب کاربری شوید.",
  },
  signup: {
    imageTitle: "به خانواده لامرد لپ‌تاپ بپیوندید.",
    imageDescription:
      "با چند ثانیه ثبت‌نام، خرید سریع‌تر و پیگیری راحت‌تر سفارش‌ها را تجربه کنید.",
    formTitle: "ساخت حساب کاربری",
    formDescription:
      "نام کاربری، شماره موبایل و رمز عبور خود را وارد کنید.",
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

        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-3 text-white"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Laptop className="size-6" />
            </span>
            <span>
              <span className="block text-lg font-black leading-none">
                لامرد لپ‌تاپ
              </span>
              <span className="mt-1 block text-xs text-white/70">
                انتخاب هوشمند، خرید آسان
              </span>
            </span>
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
        className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8"
      >
        <div className="w-full max-w-md">
          <div className="mb-7 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-foreground"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Laptop className="size-5" />
              </span>
              <span className="font-black">لامرد لپ‌تاپ</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
            >
              بازگشت به فروشگاه
              <ArrowLeft className="size-4" />
            </Link>
          </div>

          <div className="rounded-[1.75rem] border border-border/70 bg-card/85 p-6 shadow-card backdrop-blur sm:p-8">
            <header className="text-right">
              <h1 className="text-2xl font-black text-foreground">
                {copy.formTitle}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {copy.formDescription}
              </p>
            </header>

            {children}
          </div>
        </div>
      </section>
    </main>
  );
}
