"use client";
import RequestError from "@/components/feedback/RequestError";
export default function Error({ reset }: { reset: () => void }) {
  return <RequestError message="دریافت اطلاعات حساب انجام نشد. لطفاً دوباره تلاش کنید." onRetry={reset} />;
}
