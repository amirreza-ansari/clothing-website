"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function getInitialDark() {
  if (typeof window === "undefined") return false;
  try {
    const stored = localStorage.getItem("lamerd-theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return stored ? stored === "dark" : systemDark;
  } catch {
    return false;
  }
}

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(getInitialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("lamerd-theme", isDark ? "dark" : "light");
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted"
      aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
      suppressHydrationWarning
    >
      {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
