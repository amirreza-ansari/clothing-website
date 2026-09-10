import { ArrowLeft, Check, Laptop, ShieldCheck, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatNumber, formatToman } from "@/lib/format";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-14">
      <div className="mb-12 flex flex-wrap items-center justify-between gap-4">
        <a href="#" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="لامرد لپ‌تاپ، آغاز صفحه">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Laptop aria-hidden="true" size={28} /></span>
          <span><span className="block text-xl font-extrabold">لامرد لپ‌تاپ</span><span className="text-xs text-muted-foreground">انتخاب هوشمند فناوری</span></span>
        </a>
        <Badge variant="secondary">دفترچه هویت بصری</Badge>
      </div>

      <section className="relative mb-10 overflow-hidden rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -end-20 -top-24 size-80 rounded-full border-[48px] border-white/10" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <p className="mb-4 text-sm font-medium">فناوری، با زبان آشنای شما</p>
          <h1 className="text-3xl font-extrabold leading-relaxed sm:text-5xl sm:leading-snug">یک شروع روشن.<br />یک انتخاب هوشمند.</h1>
          <p className="mt-5 max-w-lg text-base leading-8">رنگ‌های زنده، نوشته‌های خوانا و جزئیاتی که تجربه انتخاب لپ‌تاپ را ساده‌تر می‌کنند.</p>
          <Button asChild variant="accent" className="mt-7"><a href="#components">کشف جزئیات <ArrowLeft aria-hidden="true" /></a></Button>
        </div>
      </section>

      <div id="components" className="grid scroll-mt-8 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>رنگ‌هایی با شخصیت</CardTitle><CardDescription>آبی برای اعتماد؛ نارنجی برای لحظه انتخاب.</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {[{ name: "آبی فناوری", color: "bg-primary", code: "#0066FF" }, { name: "نارنجی پرانرژی", color: "bg-accent", code: "#FF6B00" }, { name: "سفید تیتانیومی", color: "bg-background", code: "#F8FAFC" }, { name: "سرمه‌ای عمیق", color: "bg-[#0d1117]", code: "#0D1117" }].map((item) => (
              <div key={item.code} className="overflow-hidden rounded-xl border"><div className={`h-16 ${item.color}`} /><div className="p-3"><p className="text-sm font-medium">{item.name}</p><bdi dir="ltr" className="text-xs text-muted-foreground">{item.code}</bdi></div></div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>فارسی، خوانا و روان</CardTitle><CardDescription>قلم وزیرمتن؛ از عنوان‌ها تا ریزترین جزئیات.</CardDescription></CardHeader>
          <CardContent className="space-y-5">
            <p className="text-3xl font-extrabold leading-relaxed">همراه روزهای پرکار شما</p>
            <p className="text-sm leading-8 text-muted-foreground">برای کار، یادگیری و بازی؛ انتخابی متناسب با نیاز شما. نمایش درست نام‌هایی مانند <bdi dir="ltr">ASUS VivoBook 15</bdi> در کنار متن فارسی.</p>
            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-muted-foreground">قیمت نمونه</span><span className="text-xl font-bold">{formatToman(12500000)}</span></div>
            <p className="text-sm text-muted-foreground">{formatNumber(24)} ماه ضمانت · {formatNumber(16)} گیگابایت حافظه</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>انتخاب‌های روشن</CardTitle><CardDescription>نمونه دکمه‌ها و نشان‌ها در حالت‌های مختلف.</CardDescription></CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-3"><Button><ShoppingBag aria-hidden="true" />دکمه اصلی</Button><Button variant="accent">پیشنهاد ویژه <ArrowLeft aria-hidden="true" /></Button></div>
            <div className="flex flex-wrap gap-3"><Button variant="outline">مشاهده جزئیات</Button><Button variant="ghost">بیشتر بدانید</Button><Button disabled>ناموجود</Button></div>
            <Separator />
            <div className="flex flex-wrap gap-2"><Badge><Check size={12} aria-hidden="true" />موجود</Badge><Badge variant="accent">{formatNumber(15)}٪ تخفیف</Badge><Badge variant="secondary">ضمانت اصالت</Badge></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>جزئیات، بدون ابهام</CardTitle><CardDescription>نمونه ورودی‌ها با برچسب و راهنمای روشن.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="name">نام و نام خانوادگی</Label><Input id="name" autoComplete="name" placeholder="مثلاً سارا احمدی" /></div>
            <div className="space-y-2"><Label htmlFor="email">ایمیل</Label><Input id="email" type="email" dir="ltr" autoComplete="email" placeholder="name@example.com" className="text-start" /></div>
            <div className="space-y-2"><Label htmlFor="phone">شماره همراه</Label><Input id="phone" type="tel" dir="ltr" aria-invalid="true" aria-describedby="phone-error" defaultValue="0912" /><p id="phone-error" className="text-xs text-destructive">شماره همراه باید ۱۱ رقم باشد. این یک نمونه خطاست.</p></div>
          </CardContent>
        </Card>
      </div>
      <div className="mt-8 flex items-start gap-3 rounded-xl bg-muted p-5 text-sm leading-7 text-muted-foreground"><ShieldCheck className="mt-1 shrink-0" aria-hidden="true" /><p>این صفحه پیش‌نمایش هویت بصری لامرد لپ‌تاپ است. فروشگاه و امکان خرید در مراحل بعدی آماده می‌شوند.</p></div>
    </main>
  );
}
