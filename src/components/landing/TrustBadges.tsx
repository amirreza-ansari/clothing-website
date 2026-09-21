import { Shield, Headphones, Truck, BadgeCheck } from "lucide-react";

import type { SiteContent } from "@/types/site-content";
const icons = [Shield, Headphones, Truck, BadgeCheck];
export default function TrustBadges({
  badges,
}: {
  badges: SiteContent["trust"];
}) {
  return (
    <section className="my-6 rounded-2xl border border-border/60 bg-card p-4 sm:my-10 sm:p-6">
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-4">
        {badges.map((badge, idx) => {
          const Icon = icons[idx % icons.length];
          return (
            <div key={idx} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-start sm:gap-3 sm:text-right">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary sm:size-12">
                <Icon className="size-5 sm:size-6" />
              </div>
              <div>
                <h3 className="mb-1 text-xs font-bold sm:text-sm">{badge.title}</h3>
                <p className="text-[10px] leading-5 text-muted-foreground sm:text-xs">
                  {badge.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
