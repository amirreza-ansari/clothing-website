import { siteOrigin } from "@/lib/site-origin";
import type { Metadata } from "next";
import { DirectionProvider } from "@/components/direction-provider";
import { ThemeInitScript } from "@/components/theme-init-script";
import CartStoreHydrator from "@/components/cart/CartStoreHydrator";
import ChatWidget from "@/components/chat/ChatWidget";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteOrigin()),
    applicationName: "لپ ایران",
    verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
    icons: { icon: "/images/website-icon.png", apple: "/images/website-icon.png" },
    robots: process.env.DEPLOYMENT_ENV === "production" ? undefined : { index: false, follow: false },
    title: "لپ ایران | انتخاب هوشمند فناوری",
    description: "لپ ایران؛ فروشگاه تخصصی لپ‌تاپ، سخت‌افزار و لوازم جانبی در لامرد.",
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const themeInitScript = `
    (function () {
      try {
        var stored = localStorage.getItem("lamerd-theme");
        var systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        var isDark = stored ? stored === "dark" : systemDark;
        if (isDark) document.documentElement.classList.add("dark");
      } catch (e) {}
    })();
  `;

  return (
    <html lang="fa-IR" dir="rtl" className="min-h-full antialiased" suppressHydrationWarning>
      <head><link rel="preload" href="/fonts/Vazirmatn.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body className="min-h-screen">
        <ThemeInitScript html={themeInitScript} />
        <DirectionProvider>
          <CartStoreHydrator />
          {children}
          <ChatWidget />
        </DirectionProvider>
      </body>
    </html>
  );
}
