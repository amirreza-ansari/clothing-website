import { PricingStatus } from "@/components/admin/PricingStatus";

export const dynamic = "force-dynamic";

export default function AdminPricingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 data-mentor="page-heading" className="text-2xl font-black text-foreground">قیمت‌گذاری پویا</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          نرخ لحظه‌ای دلار و درهم از nerkh-api.ir و به‌روزرسانی محصولات پویا.
        </p>
      </div>

      <PricingStatus />
    </div>
  );
}
