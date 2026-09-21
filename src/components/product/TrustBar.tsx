import { BadgeCheck, Headphones, RotateCcw, Truck } from "lucide-react";

const features = [
  {
    icon: BadgeCheck,
    title: "ضمانت اصالت کالا",
    description: "کالای اورجینال با گارانتی معتبر",
  },
  {
    icon: RotateCcw,
    title: "بازگشت ۷ روزه",
    description: "در صورت عدم رضایت",
  },
  {
    icon: Truck,
    title: "ارسال سریع",
    description: "به سراسر کشور",
  },
  {
    icon: Headphones,
    title: "پشتیبانی فنی",
    description: "پاسخگویی ۲۴ ساعته",
  },
];

export default function TrustBar() {
  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {features.map((feature) => (
          <div key={feature.title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-right">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <feature.icon className="size-5" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold sm:text-sm text-foreground">{feature.title}</h3>
              <p className="mt-1 text-[11px] leading-5 sm:text-xs text-muted-foreground">
                {feature.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
