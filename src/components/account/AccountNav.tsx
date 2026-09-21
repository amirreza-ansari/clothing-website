"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LayoutDashboard, LogOut, MapPin, ShoppingBag, UserRound } from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "پیشخوان", icon: LayoutDashboard },
  { href: "/account/orders", label: "سفارش‌های من", icon: ShoppingBag },
  { href: "/account/addresses", label: "آدرس‌های من", icon: MapPin },
  { href: "/account/profile", label: "اطلاعات حساب", icon: UserRound },
  { href: "/favorites", label: "علاقه‌مندی‌ها", icon: Heart },
];

export default function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="منوی حساب کاربری" className="grid grid-cols-2 gap-1 p-3 sm:grid-cols-3 lg:grid-cols-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors hover:bg-muted", active && "bg-primary/10 text-primary hover:bg-primary/15")}><Icon className="size-4 shrink-0" aria-hidden="true" />{label}</Link>;
      })}
      <form action={logoutUser}><button type="submit" className="flex w-full items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"><LogOut className="size-4" aria-hidden="true" />خروج از حساب</button></form>
    </nav>
  );
}
