"use client";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fa-IR" dir="rtl">
      <body style={{ margin: 0, background: "#0d1117", color: "#f1f5f9", fontFamily: "Tahoma, sans-serif" }}>
        <main style={{ maxWidth: 480, margin: "15vh auto", padding: 24, textAlign: "center", lineHeight: 2 }}>
          <h1>بارگذاری فروشگاه انجام نشد</h1>
          <p>مشکلی موقت پیش آمده است. لطفاً دوباره تلاش کنید.</p>
          <button onClick={retry} style={{ padding: "12px 24px", background: "#0066ff", color: "white", border: 0, borderRadius: 12, cursor: "pointer", font: "inherit" }}>تلاش دوباره</button>
          {/* A document navigation can recover even when the router failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <p><a href="/" style={{ color: "#9cc4ff" }}>بازگشت به فروشگاه</a></p>
        </main>
      </body>
    </html>
  );
}
