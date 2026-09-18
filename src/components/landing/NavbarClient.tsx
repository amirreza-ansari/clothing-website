"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [cartItemsCount, setCartItemsCount] = useState(0);

  useEffect(() => {
    const syncCartCount = () => {
      setCartItemsCount(useCartStore.getState().totalItemsCount());
    };

    syncCartCount();
    return useCartStore.subscribe(syncCartCount);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      {announcement && (
        <div className="border-b border-border/50 bg-primary px-4 py-2 text-center text-sm text-primary-foreground">
          <p>{announcement}</p>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold text-primary"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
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
            <div className="hidden sm:block">
              <div className="text-lg font-extrabold leading-none">
                {storeName}
              </div>
              <div className="text-[10px] font-normal text-muted-foreground">
                {tagline}
              </div>
            </div>
          </Link>

          <div className="hidden flex-1 max-w-xl lg:block">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="جستجوی لپ‌تاپ، موبایل، قطعات و ..."
                className="w-full pr-10 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              <Search className="size-5" />
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative hidden sm:inline-flex"
              aria-label={`علاقه‌مندی‌ها (${formatNumber(favoriteCount)} کالا)`}
            >
              <Link href="/favorites">
                <Heart className="size-5" />
                {favoriteCount > 0 ? (
                  <span className="absolute -top-1 -left-1 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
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
                <span className="absolute -top-1 -left-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {formatNumber(cartItemsCount)}
                </span>
              </Link>
            </Button>

            <ThemeToggle />

            <div className="h-6 w-px bg-border mx-2 hidden sm:block" />

            {user ? (
              <div className="hidden h-11 shrink-0 items-center gap-2 rounded-xl border border-border bg-muted/60 pl-1 pr-2 sm:flex">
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
                className="hidden h-11 px-3 sm:inline-flex"
              >
                <Link href="/login">
                  <User className="size-4" />
                  <span>ورود / ثبت نام</span>
                </Link>
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label={
                isMobileMenuOpen ? "بستن منوی فروشگاه" : "باز کردن منوی فروشگاه"
              }
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="mt-3 lg:hidden">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="جستجوی محصولات..."
                className="w-full pr-10"
                autoFocus
              />
            </div>
          </div>
        )}
      </div>

      <MegaMenu
        navigation={navigation}
        isMobileMenuOpen={isMobileMenuOpen}
        user={user}
      />
    </header>
  );
}
