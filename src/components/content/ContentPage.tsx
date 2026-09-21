import type { ReactNode } from "react";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function ContentPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="min-h-screen bg-background text-right">
    <Navbar />
    <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-10">
      <nav aria-label="مسیر صفحه" className="mb-4 text-xs sm:mb-6 sm:text-sm text-muted-foreground"><Link href="/" className="hover:text-primary">خانه</Link><span aria-hidden="true"> / </span>{title}</nav>
      <h1 className="text-xl font-black sm:text-3xl">{title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground sm:mt-4 sm:text-base sm:leading-8">{description}</p>
      <div className="mt-5 sm:mt-8">{children}</div>
    </main>
    <Footer />
  </div>;
}
