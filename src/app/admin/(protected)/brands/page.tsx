import BrandManager from "@/components/admin/BrandManager";
import { getAdminBrands } from "@/lib/brands";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
export const dynamic = "force-dynamic";
export default async function BrandsAdminPage() {
  const [brands, categories] = await Promise.all([getAdminBrands(), getAdminCategoryOptions()]);
  return <div className="space-y-6"><div><h1 data-mentor="page-heading" className="text-2xl font-black">مدیریت برندها</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">برندها، تصاویر و دسته‌بندی‌های آن‌ها را مدیریت کنید و برندهای صفحه اصلی را انتخاب کنید. برندهای قبلی فروشگاه در این فهرست حفظ شده‌اند.</p></div><BrandManager brands={brands} categories={categories} /></div>;
}
