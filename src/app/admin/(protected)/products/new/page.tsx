import Link from "next/link";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await getAdminCategoryOptions();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-foreground">افزودن محصول جدید</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            اطلاعات محصول و روش قیمت‌گذاری آن را وارد کنید.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/products">بازگشت به محصولات</Link>
        </Button>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
