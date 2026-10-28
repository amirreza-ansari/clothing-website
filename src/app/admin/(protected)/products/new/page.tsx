import { getAdminBrands, getBrandCategories } from "@/lib/brands";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { getAdminProductFormInitial } from "@/lib/admin-product-form";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ savedProduct?: string | string[]; duplicate?: string | string[] }> }) {
  const { savedProduct, duplicate } = await searchParams;
  if (typeof savedProduct === "string" && /^[a-f\d]{24}$/i.test(savedProduct)) redirect(`/admin/products/${savedProduct}`);
  if (duplicate !== undefined && (typeof duplicate !== "string" || !/^[a-f\d]{24}$/i.test(duplicate))) notFound();
  const initial = typeof duplicate === "string" ? await getAdminProductFormInitial(duplicate, true) : undefined;
  if (duplicate !== undefined && !initial) notFound();
  const [categories, brands, brandCategories] = await Promise.all([getAdminCategoryOptions(), getAdminBrands(), getBrandCategories()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 data-mentor="page-heading" className="text-2xl font-black text-foreground">{initial ? "کپی محصول" : "افزودن محصول جدید"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {initial
              ? `ایجاد محصول جدید بر اساس «${initial.name}»`
              : "اطلاعات محصول و روش قیمت‌گذاری آن را وارد کنید."}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/products">بازگشت به محصولات</Link>
        </Button>
      </div>

      {initial ? (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-7">
          اطلاعات و تصاویر محصول کپی شده‌اند. نام، مشخصات، قیمت و نشانی صفحه را بررسی و ویرایش کنید.
          موجودی و امتیاز محصول جدید صفر است. محصول فقط پس از ذخیره منتشر می‌شود و محصول اصلی تغییر نمی‌کند.
        </div>
      ) : null}
      <ProductForm key={typeof duplicate === "string" ? duplicate : "new"} initial={initial ?? undefined} brands={brands} brandCategories={brandCategories} categories={categories} />
    </div>
  );
}
