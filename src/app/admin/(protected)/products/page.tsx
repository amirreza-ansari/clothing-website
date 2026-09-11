import Link from "next/link";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { serializePricing } from "@/lib/pricing";
import { AdminProductList } from "@/components/admin/AdminProductList";
import { Button } from "@/components/ui/button";
import type { AdminProductListItem } from "@/types/admin";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await connectDB();

  const [products, categories] = await Promise.all([
    ProductModel.find().sort({ updatedAt: -1 }).lean(),
    CategoryModel.find().select("name").lean(),
  ]);

  const categoryNames = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );

  const items: AdminProductListItem[] = products.map((product) => {
    const pricing = serializePricing(product.pricing);
    const discountPercent = Number(product.discountPercent ?? 0);
    const price = Number(product.price ?? 0);

    return {
      _id: product._id.toString(),
      name: product.name,
      slug: product.slug,
      brand: product.brand,
      categoryName: categoryNames.get(product.categoryId.toString()) ?? "نامشخص",
      price,
      finalPrice: Math.round(price * (1 - discountPercent / 100)),
      stock: Number(product.stock ?? 0),
      discountPercent,
      pricingMode: pricing.mode,
      currency: pricing.currency,
      foreignPrice: pricing.foreignPrice,
      markupPercent: pricing.markupPercent,
      fxRate: pricing.fxRate,
      fxUpdatedAt: pricing.fxUpdatedAt,
      updatedAt:
        product.updatedAt instanceof Date
          ? product.updatedAt.toISOString()
          : String(product.updatedAt),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-foreground">مدیریت محصولات</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ایجاد، ویرایش و حذف محصولات فروشگاه.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">افزودن محصول جدید</Link>
        </Button>
      </div>

      <AdminProductList products={items} />
    </div>
  );
}
