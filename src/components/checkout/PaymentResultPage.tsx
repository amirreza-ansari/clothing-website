import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Home,
  ReceiptText,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import PaymentBreadcrumb from "./PaymentBreadcrumb";
import ClearCartOnPaidOrder from "./ClearCartOnPaidOrder";
import { Button } from "@/components/ui/button";

type PaymentResultPageProps = {
  /** Derived on the server from the stored order, never from the URL. */
  isSuccess: boolean;
  orderId?: string;
  refId?: string;
  message?: string;
};

export default function PaymentResultPage({
  isSuccess,
  orderId,
  refId,
  message,
}: PaymentResultPageProps) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {isSuccess && orderId ? <ClearCartOnPaidOrder orderId={orderId} /> : null}

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8 lg:pb-16">
        <PaymentBreadcrumb />

        <div className="mt-8 rounded-3xl border border-border bg-card p-6 text-center shadow-card sm:p-10">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-muted">
            {isSuccess ? (
              <CheckCircle2 className="size-12 text-emerald-500" />
            ) : (
              <XCircle className="size-12 text-destructive" />
            )}
          </div>

          <h1 className="mt-6 text-2xl font-black text-foreground sm:text-3xl">
            {isSuccess ? "پرداخت با موفقیت انجام شد" : "پرداخت ناموفق بود"}
          </h1>

          <p className="mt-3 text-sm leading-8 text-muted-foreground">
            {isSuccess
              ? (message || "سفارش شما ثبت شد و پس از پردازش، برای شما ارسال خواهد شد.")
              : (message || "تراکنش پرداخت تکمیل نشد. لطفا دوباره تلاش کنید.")}
          </p>

          {(orderId || refId) ? (
            <div className="mt-6 rounded-2xl bg-muted p-4">
              <div className="flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground">
                <ReceiptText className="size-4 text-primary" />
                اطلاعات تراکنش
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                {orderId ? (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">شناسه سفارش</dt>
                    <dd className="font-black text-foreground" dir="ltr">
                      {orderId}
                    </dd>
                  </div>
                ) : null}

                {refId ? (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">کد پیگیری زرین‌پال</dt>
                    <dd className="font-black text-foreground" dir="ltr">
                      {refId}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {orderId && <Button asChild variant="outline" className="h-12 px-6"><Link href={`/account/orders/${orderId}`}><ReceiptText className="size-4" />جزئیات و پیگیری سفارش</Link></Button>}
            <Button asChild className="h-12 px-6">
              <Link href="/">
                <Home className="size-4" />
                بازگشت به صفحه اصلی
              </Link>
            </Button>

            {!isSuccess ? (
              <Button asChild variant="outline" className="h-12 px-6">
                <Link href="/checkout/payment">
                  <ArrowLeft className="size-4" />
                  تلاش دوباره
                </Link>
              </Button>
            ) : null}
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs font-semibold leading-6 text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            پرداخت از طریق درگاه امن زرین‌پال انجام شده است.
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
