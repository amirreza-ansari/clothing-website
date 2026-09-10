"use client";

import { Mail, Phone, MapPin, AtSign, Globe, Share2, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const footerLinks = {
  about: {
    title: "درباره ما",
    links: [
      { label: "تماس با ما", href: "/contact" },
      { label: "درباره لامرد لپ‌تاپ", href: "/about" },
      { label: "همکاری با ما", href: "/careers" },
      { label: "فرصت‌های شغلی", href: "/jobs" },
    ],
  },
  services: {
    title: "خدمات مشتریان",
    links: [
      { label: "پیگیری سفارش", href: "/track" },
      { label: "رویه‌های ارسال و پرداخت", href: "/shipping" },
      { label: "شرایط و قوانین", href: "/terms" },
      { label: "حریم خصوصی", href: "/privacy" },
    ],
  },
  support: {
    title: "راهنمای سریع",
    links: [
      { label: "صفحه اصلی", href: "/" },
      { label: "محصولات", href: "/products" },
      { label: "پشتیبانی", href: "/support" },
      { label: "تماس با ما", href: "/contact" },
    ],
  },
};

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="text-lg font-extrabold">لامرد لپ‌تاپ</div>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              فروشگاه تخصصی لپ‌تاپ و تجهیزات کامپیوتری با ضمانت اصالت کالا و پشتیبانی ۲۴ ساعته
            </p>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-4" />
                <span>۰۲۱-۱۲۳۴۵۶۷۸</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="size-4" />
                <span>info@lamerdlaptop.ir</span>
              </div>
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="size-4 mt-1" />
                <span>تهران، خیابان ولیعصر، پلاک ۱۲۳۴</span>
              </div>
            </div>
          </div>

          {Object.values(footerLinks).map((section, idx) => (
            <div key={idx}>
              <h3 className="mb-4 font-bold">{section.title}</h3>
              <ul className="space-y-2">
                {section.links.map((link, linkIdx) => (
                  <li key={linkIdx}>
                    <a
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="mb-4 font-bold">عضویت در خبرنامه</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              از جدیدترین محصولات و تخفیف‌ها با خبر شوید
            </p>
            <div className="flex gap-2">
              <Input type="email" placeholder="ایمیل خود را وارد کنید" />
              <Button size="icon">
                <Send className="size-4" />
              </Button>
            </div>

            <div className="mt-6">
              <h4 className="mb-3 text-sm font-bold">ما را دنبال کنید</h4>
              <div className="flex gap-2">
                {[
                  { icon: AtSign, href: "#" },
                  { icon: Globe, href: "#" },
                  { icon: Share2, href: "#" },
                  { icon: MessageCircle, href: "#" },
                ].map((social, idx) => (
                  <a
                    key={idx}
                    href={social.href}
                    className="flex size-9 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:border-primary hover:bg-muted"
                  >
                    <social.icon className="size-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-center text-sm text-muted-foreground">
              © ۱۴۰۳ تمامی حقوق این وب‌سایت برای فروشگاه لامرد لپ‌تاپ محفوظ است
            </p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-12 w-16 rounded-lg border border-border bg-muted" />
                <div className="h-12 w-16 rounded-lg border border-border bg-muted" />
                <div className="h-12 w-16 rounded-lg border border-border bg-muted" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
