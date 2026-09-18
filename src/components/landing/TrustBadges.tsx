"use client";

import { Shield, Headphones, Truck, BadgeCheck } from "lucide-react";

import type { SiteContent } from "@/types/site-content";
const icons = [Shield, Headphones, Truck, BadgeCheck];
export default function TrustBadges({
  badges,
}: {
  badges: SiteContent["trust"];
}) {
  return (
    <section className="my-12 rounded-2xl bg-muted p-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {badges.map((badge, idx) => {
          const Icon = icons[idx % icons.length];
          return (
            <div key={idx} className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Icon className="size-6" />
              </div>
              <div>
                <h3 className="mb-1 font-bold">{badge.title}</h3>
                <p className="text-sm text-muted-foreground">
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
