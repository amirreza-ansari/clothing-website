import type { ReactNode } from "react";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function ContentPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="min-h-screen bg-background text-right">
    <Navbar />
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav aria-label="مسیر صفحه" className="mb-6 text-sm text-muted-foreground"><Link href="/" className="hover:text-primary">خانه</Link><span aria-hidden="true"> / </span>{title}</nav>
      <h1 className="text-3xl font-black">{title}</h1>
      <p className="mt-4 max-w-3xl text-muted-foreground leading-8">{description}</p>
      <div className="mt-8">{children}</div>
    </main>
    <Footer />
  </div>;
}
