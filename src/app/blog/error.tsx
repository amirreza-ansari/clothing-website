"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="p-16 text-center">
      <h1 className="text-xl font-bold">دریافت وبلاگ ممکن نشد</h1>
      <p className="my-5">لطفاً کمی بعد دوباره تلاش کنید.</p>
      <button onClick={reset} className="admin-button">
        تلاش دوباره
      </button>
    </main>
  );
}
