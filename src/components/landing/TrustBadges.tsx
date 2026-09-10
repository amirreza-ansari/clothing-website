"use client";

import { Shield, Headphones, Truck, BadgeCheck } from "lucide-react";

const badges = [
  {
    icon: Shield,
    title: "پرداخت امن",
    description: "با درگاه‌های معتبر بانکی",
  },
  {
    icon: Headphones,
    title: "پشتیبانی ۲۴ ساعته",
    description: "از ۹ صبح تا ۹ شب پاسخگوی شما",
  },
  {
    icon: Truck,
    title: "ارسال سریع",
    description: "به سراسر کشور تحویل سریع",
  },
  {
    icon: BadgeCheck,
    title: "تضمین اصالت کالا",
    description: "با ضمانت بازگشت تا ۷ روز",
  },
];

export default function TrustBadges() {
  return (
    <section className="my-12 rounded-2xl bg-muted p-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {badges.map((badge, idx) => (
          <div key={idx} className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <badge.icon className="size-6" />
            </div>
            <div>
              <h3 className="mb-1 font-bold">{badge.title}</h3>
              <p className="text-sm text-muted-foreground">{badge.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
