export default function Loading() {
  return (
    <main
      aria-label="در حال دریافت وبلاگ"
      className="mx-auto max-w-7xl animate-pulse space-y-8 p-8"
    >
      <div className="h-12 w-48 rounded-xl bg-muted" />
      <div className="grid gap-5 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-96 rounded-3xl bg-muted" />
        ))}
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        در حال دریافت مقالات…
      </p>
    </main>
  );
}
