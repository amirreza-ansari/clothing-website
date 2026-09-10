import type { Metadata } from "next";
import CartPage from "@/components/cart/CartPage";

export const metadata: Metadata = {
  title: "سبد خرید | لامرد لپ‌تاپ",
  description: "مدیریت کالاهای موجود در سبد خرید لامرد لپ‌تاپ.",
};

export default function Page() {
  return <CartPage />;
}
