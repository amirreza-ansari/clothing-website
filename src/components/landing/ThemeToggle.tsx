"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const getSnapshot = () =>
  typeof document !== "undefined" &&
  document.documentElement.classList.contains("dark");

const getServerSnapshot = () => false;

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", onStoreChange);
  window.addEventListener("lamerd-theme-change", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("lamerd-theme-change", onStoreChange);
  };
}

export default function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleTheme = () => {
    const nextDark = !isDark;
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("lamerd-theme", nextDark ? "dark" : "light");
    window.dispatchEvent(new Event("lamerd-theme-change"));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted"
      aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
    >
      {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
