"use client";

import { Laptop, Monitor, Mouse, Headphones, Cable, Gamepad2, Tablet, HardDrive } from "lucide-react";

const categories = [
  { name: "لپ‌تاپ", icon: Laptop, href: "/category/laptop", color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400" },
  { name: "مانیتور", icon: Monitor, href: "/category/monitor", color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400" },
  { name: "گیمینگ", icon: Gamepad2, href: "/category/gaming", color: "bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400" },
  { name: "لوازم جانبی", icon: Mouse, href: "/category/accessories", color: "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400" },
  { name: "هدفون", icon: Headphones, href: "/category/headphones", color: "bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400" },
  { name: "تبلت", icon: Tablet, href: "/category/tablet", color: "bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-400" },
  { name: "کابل", icon: Cable, href: "/category/cables", color: "bg-yellow-50 text-yellow-600 dark:bg-yellow-950/50 dark:text-yellow-400" },
  { name: "تعمیرات", icon: HardDrive, href: "/category/repairs", color: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400" },
];

export default function CategoryIcons() {
  return (
    <section className="my-12">
      <div className="grid grid-cols-4 gap-4 sm:grid-cols-8">
        {categories.map((cat) => (
          <a
            key={cat.name}
            href={cat.href}
            className="group flex flex-col items-center gap-3 rounded-xl p-4 transition-all hover:scale-105"
          >
            <div className={`flex size-16 items-center justify-center rounded-full ${cat.color} transition-all group-hover:shadow-lg`}>
              <cat.icon className="size-8" />
            </div>
            <span className="text-center text-xs font-medium text-foreground sm:text-sm">{cat.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
