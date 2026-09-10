import type { Metadata } from "next";
import { DirectionProvider } from "@/components/direction-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "لامرد لپ‌تاپ | انتخاب هوشمند فناوری",
  description: "لامرد لپ‌تاپ؛ فروشگاه تخصصی لپ‌تاپ، سخت‌افزار و لوازم جانبی در لامرد.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa-IR" dir="rtl" className="min-h-full antialiased">
      <body className="min-h-screen">
        <DirectionProvider>{children}</DirectionProvider>
      </body>
    </html>
  );
}
