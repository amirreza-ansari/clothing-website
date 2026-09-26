import { resolveCategoryIds } from "@/lib/catalog/list-products";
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
  const params = await searchParams;
  const categorySlug = typeof params.category === "string" ? params.category : "";
  await connectDB();
  const categoryIds = await resolveCategoryIds(categorySlug || null);
  const { q, status, regex, page, skip } = adminQuery(params);
  const available = {
    $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }],
  };
  const filter = {
    ...(categoryIds ? { categoryId: { $in: categoryIds } } : {}),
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

  const [products, categories, total, unfilteredTotal] = await Promise.all([
    ProductModel.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(20)
      .lean(),
    CategoryModel.find().select("name slug").sort({ name: 1 }).lean(),
    ProductModel.countDocuments(filter),
    Object.keys(filter).length > 0
      ? ProductModel.countDocuments({})
      : Promise.resolve(null),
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
          <h1 data-mentor="page-heading" className="text-2xl font-black text-foreground">
            مدیریت محصولات
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ایجاد، ویرایش و حذف محصولات فروشگاه.
          </p>
          <p className="mt-2 text-sm font-bold text-foreground">
            تعداد کل محصولات: {(unfilteredTotal ?? total).toLocaleString("fa-IR")}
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
      >
        <select name="category" aria-label="فیلتر دسته‌بندی" defaultValue={categorySlug} className="sm:max-w-52">
          <option value="">همه دسته‌بندی‌ها</option>
          {categories.map((category) => <option key={String(category._id)} value={category.slug}>{category.name}</option>)}
        </select>
      </SearchFilter>
      <p className="text-sm text-muted-foreground">
        {items.length > 0 ? (
          <>
            نمایش {(skip + 1).toLocaleString("fa-IR")} تا{" "}
            {(skip + items.length).toLocaleString("fa-IR")} از{" "}
            {total.toLocaleString("fa-IR")} محصول
          </>
        ) : (
          <>تعداد نتایج: {total.toLocaleString("fa-IR")}</>
        )}
      </p>
      <AdminProductList products={items} startIndex={skip} />
      <Pagination
        page={page}
        total={total}
        path="/admin/products"
        extraParams={categorySlug ? { category: categorySlug } : {}}
        q={q}
        status={status}
      />
    </div>
  );
}
