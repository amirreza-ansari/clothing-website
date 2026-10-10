"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  MapPin,
  Package,
  Settings2,
  UserRound,
} from "lucide-react";
import type { AuthUser } from "@/types/user";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import LogoutConfirm from "@/components/auth/LogoutConfirm";

const profileLinks = [
  { href: "/account", label: "پیشخوان حساب", description: "نمای کلی حساب شما", icon: LayoutDashboard },
  { href: "/account/orders", label: "سفارش‌های من", description: "پیگیری خریدها و ارسال", icon: Package },
  { href: "/account/addresses", label: "آدرس‌های من", description: "مدیریت آدرس‌های ارسال", icon: MapPin },
  { href: "/account/profile", label: "اطلاعات حساب", description: "نام و اطلاعات تماس", icon: Settings2 },
  { href: "/favorites", label: "علاقه‌مندی‌ها", description: "کالاهای ذخیره‌شده", icon: Heart },
];

export default function UserProfileMenu({ user }: { user: AuthUser }) {
  const [open, setOpen] = useState(false);
  const initial = user.name.trim().charAt(0) || "ل";

  return (
    <div
      className="relative hidden lg:block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-2 rounded-2xl border border-border bg-muted/60 px-2.5 py-1.5 text-right transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-black text-primary-foreground">
          {initial}
        </span>
        <span className="min-w-0 max-w-28">
          <span className="block truncate text-xs font-black">{user.name}</span>
          <span className="mt-0.5 block truncate text-[10px] text-muted-foreground" dir="ltr">
            {user.mobileNumber}
          </span>
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      <div
        role="menu"
        aria-label="گزینه‌های حساب کاربری"
        className={cn(
          "absolute left-0 top-full z-[70] w-80 origin-top-left rounded-2xl border border-border bg-card p-2 text-right shadow-2xl shadow-slate-950/10 transition-all duration-150",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        )}
      >
        <div className="mb-1 flex items-center gap-3 rounded-xl bg-primary/5 px-3 py-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-black">{user.name}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground" dir="ltr">{user.mobileNumber}</p>
          </div>
        </div>

        <div className="space-y-0.5">
          {profileLinks.map(({ href, label, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold">{label}</span>
                <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                  {href === "/favorites" ? `${formatNumber(user.favoriteCount)} کالا ذخیره‌شده` : description}
                </span>
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-2 border-t border-border pt-2">
          <LogoutConfirm
            label="خروج از حساب کاربری"
            triggerClassName="w-full justify-start px-3 text-destructive hover:bg-destructive/10"
          />
        </div>
      </div>
    </div>
  );
}
