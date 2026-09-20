import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import type { Metadata } from "next";
import CartPage from "@/components/cart/CartPage";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "سبد خرید | لپ ایران",
  description: "مدیریت کالاهای موجود در سبد خرید لپ ایران.",
};

export default async function Page() {
  const user = await getCurrentUser();

  return <CartPage user={user} navbar={<Navbar />} footer={<Footer />} />;
}
