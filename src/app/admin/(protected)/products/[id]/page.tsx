import { getAdminBrands, getBrandCategories } from "@/lib/brands";
import Link from "next/link";
import { Copy, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { getAdminProductFormInitial } from "@/lib/admin-product-form";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;

  const [categories, initial, brands, brandCategories] = await Promise.all([
    getAdminCategoryOptions(),
    getAdminProductFormInitial(id),
    getAdminBrands(), getBrandCategories(),
  ]);

  if (!initial) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 data-mentor="page-heading" className="text-2xl font-black text-foreground">ویرایش محصول</h1>
          <p className="mt-1 text-sm text-muted-foreground">{initial.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href={`/admin/products/new?duplicate=${id}`}>
              <Copy className="size-4" aria-hidden="true" />
              کپی محصول
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/product/${encodeURIComponent(initial.slug)}`} target="_blank" rel="noopener noreferrer" title="مشاهده محصول در زبانه جدید">
              <ExternalLink className="size-4" aria-hidden="true" />
              مشاهده محصول
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/products">بازگشت به محصولات</Link>
          </Button>
        </div>
      </div>

      <ProductForm brands={brands} brandCategories={brandCategories} categories={categories} initial={initial} />
    </div>
  );
}
