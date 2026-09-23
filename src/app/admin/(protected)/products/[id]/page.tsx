import { getAdminBrands, getBrandCategories } from "@/lib/brands";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { serializePricing } from "@/lib/pricing";
import { getSpecAttributes } from "@/lib/product-specs";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";
import type { AdminProductFormInitial } from "@/types/admin";
import type { ProductBadge, ProductBrand } from "@/types/product";

export const dynamic = "force-dynamic";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  const [categories, product, brands, brandCategories] = await Promise.all([
    getAdminCategoryOptions(),
    connectDB().then(() => ProductModel.findById(id).lean()),
    getAdminBrands(), getBrandCategories(),
  ]);

  if (!product) notFound();

  const pricing = serializePricing(product.pricing);
  const initial: AdminProductFormInitial = {
    _id: product._id.toString(),
    name: product.name,
    description: product.description ?? "",
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    slug: product.slug,
    brand: product.brand as ProductBrand,
    categoryId: product.categoryId.toString(),
    pricingMode: pricing.mode,
    fixedPrice: pricing.mode === "fixed" ? Number(product.price ?? 0) : 0,
    currency: pricing.currency,
    foreignPrice: pricing.foreignPrice,
    markupPercent: pricing.markupPercent,
    roundingZeros: pricing.roundingZeros,
    discountPercent: Number(product.discountPercent ?? 0),
    stock: Number(product.stock ?? 0),
    images: (product.images ?? []).map(String),
    colors: (product.colors ?? []).map(String),
    specs: {
      attributes: getSpecAttributes(product.specs),
      cpu: product.specs.cpu,
      gpu: product.specs.gpu,
      ram: Number(product.specs.ram ?? 0),
      storage: product.specs.storage,
      screenSize: Number(product.specs.screenSize ?? 0),
    },
    warranty: product.warranty,
    badges: (product.badges ?? []) as ProductBadge[],
    rating: Number(product.rating ?? 0),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 data-mentor="page-heading" className="text-2xl font-black text-foreground">ویرایش محصول</h1>
          <p className="mt-1 text-sm text-muted-foreground">{product.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href={`/product/${encodeURIComponent(product.slug)}`} target="_blank" rel="noopener noreferrer" title="مشاهده محصول در زبانه جدید">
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
