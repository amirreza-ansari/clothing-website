import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import AccountNav from "@/components/account/AccountNav";
import { getCurrentUser } from "@/lib/auth";
import { formatPostalCode } from "@/lib/address";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حساب کاربری | لپ ایران", robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  // Pages check authentication as well; layouts can persist across navigation.
  const user = await getCurrentUser();
  if (!user) return children;
  return <div className="min-h-screen bg-background"><Navbar />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
      <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
        <aside className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center gap-3 border-b border-border p-5"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><UserRound className="size-6" /></span><div className="min-w-0"><p className="truncate font-bold">{user.name}</p><p dir="ltr" className="mt-1 text-right text-xs text-muted-foreground">{formatPostalCode(user.mobileNumber)}</p></div></div>
          <AccountNav />
        </aside>
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </main><Footer /></div>;
}
