"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import {
  Heart,
  LogOut,
  Menu,
  ShoppingCart,
  User,
} from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import LiveSearch from "./LiveSearch";
import { usePathname } from "next/navigation";
import { formatNumber } from "@/lib/format";
import type { AuthUser } from "@/types/user";
import { useCartStore } from "@/store/useCartStore";
import MegaMenu from "./MegaMenu";
import ThemeToggle from "./ThemeToggle";

export default function NavbarClient({
  storeName,
  tagline,
  announcement,
  navigation,
  user = null,
  favoriteCount = 0,
}: {
  storeName: string;
  tagline: string;
  announcement: string;
  navigation: { label: string; href: string }[];
  user?: AuthUser | null;
  favoriteCount?: number;
}) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cartItemsCount, setCartItemsCount] = useState(0);
  const [previousPathname, setPreviousPathname] = useState(pathname);

  // Shared layouts persist across routes; a navigation must dismiss the drawer.
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setIsMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    const syncCartCount = () => {
      setCartItemsCount(useCartStore.getState().totalItemsCount());
    };

    syncCartCount();
    return useCartStore.subscribe(syncCartCount);
  }, []);

  return (
    <Dialog.Root open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        {announcement && (
          <div className="border-b border-border/50 bg-primary px-4 py-2 text-center text-[11px] leading-5 sm:text-sm text-primary-foreground">
            <p>{announcement}</p>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-3 py-3 sm:px-4">
          <div className="flex items-center justify-between gap-2 lg:gap-4">
            <Dialog.Trigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="باز کردن منوی فروشگاه"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Trigger>
            <Link
              href="/"
              className="flex min-w-0 flex-1 items-center gap-2 text-xl font-bold text-primary lg:flex-none"
            >
              <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg sm:flex bg-primary text-primary-foreground">
                <svg
                  className="size-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="truncate text-base font-extrabold leading-6 sm:text-lg">
                  {storeName}
                </div>
                <div className="truncate text-[10px] font-normal leading-5 text-muted-foreground">
                  {tagline}
                </div>
              </div>
            </Link>

            <div className="hidden flex-1 max-w-xl lg:block">
              <LiveSearch key={pathname} />
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="relative hidden lg:inline-flex"
                aria-label={`علاقه‌مندی‌ها (${formatNumber(favoriteCount)} کالا)`}
              >
                <Link href="/favorites">
                  <Heart className="size-5" />
                  {favoriteCount > 0 ? (
                    <span className="absolute -top-0.5 -left-0.5 flex size-5 items-center justify-center rounded-full bg-accent-action text-[10px] font-bold text-accent-foreground">
                      {formatNumber(favoriteCount)}
                    </span>
                  ) : null}
                </Link>
              </Button>

              <Button asChild variant="ghost" size="icon" className="relative">
                <Link
                  href="/cart"
                  aria-label={`سبد خرید (${formatNumber(cartItemsCount)} کالا)`}
                >
                  <ShoppingCart className="size-5" />
                  <span className="absolute -top-0.5 -left-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {formatNumber(cartItemsCount)}
                  </span>
                </Link>
              </Button>

              <div className="hidden lg:block"><ThemeToggle /></div>

              <div className="h-6 w-px bg-border mx-2 hidden lg:block" />

              {user ? (
                <div className="hidden h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-muted/60 pl-1 pr-2 lg:flex">
                  <User className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 text-right">
                    <p className="max-w-24 truncate text-xs font-black leading-none">
                      {user.name}
                    </p>
                    <p
                      className="mt-1 max-w-28 truncate text-[10px] text-muted-foreground"
                      dir="ltr"
                    >
                      {user.mobileNumber}
                    </p>
                  </div>
                  <form action={logoutUser}>
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      aria-label="خروج از حساب کاربری"
                    >
                      <LogOut className="size-4" />
                    </Button>
                  </form>
                </div>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  className="hidden h-11 px-3 lg:inline-flex"
                >
                  <Link href="/login">
                    <User className="size-4" />
                    <span>ورود / ثبت نام</span>
                  </Link>
                </Button>
              )}

            </div>
          </div>

          <div className="mt-3 lg:hidden">
            <LiveSearch key={pathname} />
          </div>
        </div>

        <MegaMenu
          navigation={navigation}
          onMobileNavigate={() => setIsMobileMenuOpen(false)}
          storeName={storeName}
          user={user}
        />
      </header>
    </Dialog.Root>
  );
}
