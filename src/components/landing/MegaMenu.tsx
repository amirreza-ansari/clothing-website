"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, Laptop, Cable, Monitor, Headphones, Mouse, Gamepad2, Briefcase, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Category {
  _id: string;
  name: string;
  slug: string;
  icon: string | null;
  children?: Category[];
}

const iconMap: Record<string, LucideIcon> = {
  Laptop,
  Cable,
  Monitor,
  Headphones,
  Mouse,
  Gamepad2,
  Briefcase,
  Sparkles,
};

interface MegaMenuProps {
  isMobileMenuOpen: boolean;
}

export default function MegaMenu({ isMobileMenuOpen }: MegaMenuProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/categories/tree")
      .then((res) => res.json())
      .then((data) => {
        setCategories(data);
      })
      .catch((err) => {
        console.error("Failed to load categories:", err);
      });
  }, []);

  const menuItems = [
    { label: "صفحه اصلی", href: "/", icon: null },
    { label: "دسته‌بندی‌ها", href: "#", icon: ChevronDown, hasDropdown: true },
    { label: "پیشنهاد شگفت‌انگیز", href: "/deals", icon: null },
    { label: "برندها", href: "/brands", icon: null },
    { label: "مجله لامرد", href: "/blog", icon: null },
    { label: "پشتیبانی", href: "/support", icon: null },
  ];

  return (
    <>
      <nav className="hidden border-t border-border bg-card lg:block">
        <div className="mx-auto max-w-7xl px-4">
          <ul className="flex items-center gap-1">
            {menuItems.map((item, idx) => (
              <li key={idx} className="relative group">
                <a
                  href={item.href}
                  className="flex items-center gap-1 px-4 py-3 text-sm font-medium transition-colors hover:text-primary"
                  onMouseEnter={() => item.hasDropdown && setActiveCategory("open")}
                  onMouseLeave={() => item.hasDropdown && setActiveCategory(null)}
                >
                  {item.label}
                  {item.icon && <item.icon className="size-4" />}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {activeCategory && (
          <div
            className="absolute left-0 right-0 border-t border-border bg-card shadow-lg"
            onMouseEnter={() => setActiveCategory("open")}
            onMouseLeave={() => setActiveCategory(null)}
          >
            <div className="mx-auto max-w-7xl px-4 py-6">
              <div className="grid grid-cols-3 gap-8">
                {categories.map((cat) => {
                  const Icon = cat.icon ? iconMap[cat.icon] : Laptop;
                  return (
                    <div key={cat._id}>
                      <div className="mb-4 flex items-center gap-2 text-sm font-bold text-primary">
                        {Icon && <Icon className="size-5" />}
                        <a href={`/category/${cat.slug}`} className="hover:underline">
                          {cat.name}
                        </a>
                      </div>
                      <ul className="space-y-2">
                        {cat.children?.map((child) => {
                          const ChildIcon = child.icon ? iconMap[child.icon] : null;
                          return (
                            <li key={child._id}>
                              <a
                                href={`/category/${child.slug}`}
                                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                              >
                                {ChildIcon && <ChildIcon className="size-4" />}
                                <span>{child.name}</span>
                              </a>
                              {child.children && child.children.length > 0 && (
                                <ul className="mr-6 mt-1 space-y-1">
                                  {child.children.map((subChild) => (
                                    <li key={subChild._id}>
                                      <a
                                        href={`/category/${subChild.slug}`}
                                        className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                                      >
                                        <ChevronLeft className="size-3" />
                                        {subChild.name}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </nav>

      {isMobileMenuOpen && (
        <div className="border-t border-border bg-card lg:hidden">
          <div className="space-y-1 px-4 py-4">
            {menuItems.map((item, idx) => (
              <a
                key={idx}
                href={item.href}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
              >
                <span>{item.label}</span>
                {item.icon && <item.icon className="size-4" />}
              </a>
            ))}
            <div className="pt-4 border-t border-border mt-4">
              <Button variant="outline" className="w-full">
                ورود / ثبت نام
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
