import { adminQuery } from "@/lib/admin-query";
import { SearchFilter, Pagination } from "@/components/admin/AdminUI";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { serializePricing } from "@/lib/pricing";
import { calculateFinalPrice } from "@/lib/price-rounding";
import { AdminProductList } from "@/components/admin/AdminProductList";
import { Button } from "@/components/ui/button";
import type { AdminProductListItem } from "@/types/admin";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, status, regex, page, skip } = adminQuery(await searchParams);
  const available = {
    $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }],
  };
  const filter = {
    ...(q ? { $or: [{ name: regex }, { slug: regex }, { brand: regex }] } : {}),
    ...(status === "low"
      ? { $expr: { $lte: [available, 3] } }
      : status === "available"
        ? { $expr: { $gt: [available, 0] } }
        : status === "discount"
          ? { discountPercent: { $gt: 0 } }
          : {}),
  };
  await connectDB();

  const [products, categories, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(20)
      .lean(),
    CategoryModel.find().select("name").lean(),
    ProductModel.countDocuments(filter),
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
      categoryName:
        categoryNames.get(product.categoryId.toString()) ?? "نامشخص",
      price,
      finalPrice: calculateFinalPrice(price, discountPercent, pricing.roundingZeros),
      stock: Number(product.stock ?? 0),
      reservedStock: Number(product.reservedStock ?? 0),
      image: product.images[0] ?? "",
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
          <h1 className="text-2xl font-black text-foreground">
            مدیریت محصولات
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ایجاد، ویرایش و حذف محصولات فروشگاه.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/products/new">افزودن محصول جدید</Link>
        </Button>
      </div>

      <SearchFilter
        q={q}
        status={status}
        options={[
          { value: "low", label: "موجودی کم" },
          { value: "available", label: "موجود" },
          { value: "discount", label: "تخفیف‌دار" },
        ]}
      />
      <AdminProductList products={items} />
      <Pagination
        page={page}
        total={total}
        path="/admin/products"
        q={q}
        status={status}
      />
    </div>
  );
}
