"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminPricingStatus } from "@/types/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { mentorAuthRequired, mentorSuccess } from "@/lib/mentor/events";

function formatRate(rate: number | null): string {
  return rate === null ? "—" : rate.toLocaleString("fa-IR");
}

export function PricingStatus() {
  const router = useRouter();
  const refreshRef = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<AdminPricingStatus | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadStatus() {
    try {
      const response = await fetch("/api/admin/pricing", { cache: "no-store" });
      const data = (await response.json()) as AdminPricingStatus;
      if (response.status === 401) mentorAuthRequired();
      if (!response.ok) throw new Error();
      setStatus(data);
      setError(null);
    } catch {
      setError("دریافت وضعیت قیمت‌گذاری ممکن نشد.");
    }
  }

  useEffect(() => {
    let active = true;

    fetch("/api/admin/pricing", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as AdminPricingStatus;
        if (response.status === 401) mentorAuthRequired();
      if (!response.ok) throw new Error();
        return data;
      })
      .then((data) => {
        if (active) {
          setStatus(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("دریافت وضعیت قیمت‌گذاری ممکن نشد.");
      });

    return () => {
      active = false;
    };
  }, []);

  async function refreshPrices() {
    setRefreshing(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/pricing", { method: "POST" });
      if (response.status === 401) mentorAuthRequired();
      if (!response.ok) throw new Error();
      mentorSuccess("pricing", refreshRef.current);
      await loadStatus();
      router.refresh();
    } catch {
      setError("به‌روزرسانی نرخ‌ها ممکن نشد.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div data-mentor="pricing" className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>نرخ‌های لحظه‌ای nerkh-api.ir</CardTitle>
          <CardDescription>
            نرخ دلار و درهم که برای محاسبه قیمت محصولات پویا استفاده می‌شود.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-muted p-4">
            <div className="text-xs font-bold text-muted-foreground">دلار آمریکا (USD)</div>
            <div className="mt-2 text-2xl font-black text-foreground">
              {formatRate(status?.rates.USD ?? null)}
            </div>
          </div>
          <div className="rounded-xl bg-muted p-4">
            <div className="text-xs font-bold text-muted-foreground">درهم امارات (AED)</div>
            <div className="mt-2 text-2xl font-black text-foreground">
              {formatRate(status?.rates.AED ?? null)}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>وضعیت موتور قیمت پویا</CardTitle>
          <CardDescription>تعداد محصولات پویا و زمان آخرین دریافت نرخ.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between rounded-xl bg-muted p-4">
            <span className="text-sm font-bold text-muted-foreground">محصولات با قیمت پویا</span>
            <span className="text-xl font-black text-primary">
              {(status?.dynamicProductCount ?? 0).toLocaleString("fa-IR")}
            </span>
          </div>

          <div className="space-y-1 text-sm text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>آخرین دریافت</span>
              <span className="font-bold text-foreground">
                {status?.fetchedAt
                  ? new Intl.DateTimeFormat("fa-IR", {
                      dateStyle: "medium",
                      timeStyle: "medium",
                    }).format(new Date(status.fetchedAt))
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>منبع پاسخ</span>
              <span className="font-bold text-foreground">
                {status?.fromCache ? "کش سرور" : "درخواست زنده"}
              </span>
            </div>
          </div>

          {error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          <Button ref={refreshRef} data-mentor="pricing-refresh" onClick={refreshPrices} disabled={refreshing} className="w-full">
            {refreshing ? "در حال به‌روزرسانی..." : "به‌روزرسانی نرخ و قیمت‌ها"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
