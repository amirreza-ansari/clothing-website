/* eslint-disable @next/next/no-img-element -- Admin-managed storage URLs and upload previews use native images. */
import { CategoryModel } from "@/models/Category";
import { ProductModel } from "@/models/Product";
import { connectDB } from "@/lib/db";
import {
  PageHeading,
  Field,
  Badge,
  EmptyState,
} from "@/components/admin/AdminUI";
import ActionForm from "@/components/admin/ActionForm";
import CategoryFilterEditor from "@/components/admin/CategoryFilterEditor";
import MediaUpload from "@/components/admin/MediaUpload";
import { saveCategory, deleteCategory } from "@/app/admin/manage-actions";
import { Plus, Layers3, ChevronDown } from "lucide-react";
import Link from "next/link";
export default async function CategoriesPage() {
  await connectDB();
  const [categories, counts] = await Promise.all([
    CategoryModel.find().sort({ order: 1, name: 1 }).lean(),
    ProductModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$categoryId", count: { $sum: 1 } } },
    ]),
  ]);
  const productCounts = new Map(counts.map((c) => [String(c._id), c.count]));
  function fields(category?: (typeof categories)[number]) {
    return (
      <>
        {category && (
          <input type="hidden" name="id" value={String(category._id)} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام دسته‌بندی">
            <input
              name="name"
              required
              maxLength={100}
              defaultValue={category?.name}
            />
          </Field>
          <Field label="نامک (نشانی صفحه)">
            <input
              name="slug"
              required
              maxLength={120}
              dir="ltr"
              defaultValue={category?.slug}
              placeholder="gaming-laptops"
            />
          </Field>
          <Field label="دسته‌بندی والد">
            <select
              name="parentId"
              defaultValue={String(category?.parentId ?? "")}
            >
              <option value="">دسته‌بندی اصلی</option>
              {categories
                .filter((c) => String(c._id) !== String(category?._id))
                .map((c) => (
                  <option key={String(c._id)} value={String(c._id)}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="ترتیب نمایش">
            <input
              name="order"
              type="number"
              min={0}
              max={9999}
              defaultValue={category?.order ?? 0}
              required
            />
          </Field>
          <Field label="نماد جایگزین تصویر">
            <select name="icon" defaultValue={category?.icon ?? "Laptop"}>
              {[
                ["Laptop", "لپ‌تاپ"],
                ["Monitor", "مانیتور"],
                ["Mouse", "لوازم جانبی"],
                ["Gamepad2", "گیمینگ"],
                ["Headphones", "هدفون"],
                ["Cable", "کابل"],
                ["Tablet", "تبلت"],
                ["HardDrive", "حافظه"],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="showOnHome"
              type="checkbox"
              defaultChecked={category?.showOnHome ?? true}
            />
            نمایش در «دسته‌بندی محصولات» صفحه اصلی
          </label>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            این گزینه فقط نمایش زیر اسلایدر اصلی را کنترل می‌کند. همه دسته‌بندی‌ها و زیرمجموعه‌ها همیشه در منوی فروشگاه نمایش داده می‌شوند.
          </p>
        </div>
        <div className="my-4 space-y-4">
          <Field label="معرفی دسته‌بندی"><textarea name="description" rows={5} maxLength={12000} defaultValue={category?.description ?? ""} /></Field>
          <Field label="عنوان جستجو (اختیاری)"><input name="seoTitle" maxLength={160} defaultValue={category?.seoTitle ?? ""} /></Field>
          <Field label="توضیح جستجو (اختیاری)"><textarea name="seoDescription" maxLength={320} defaultValue={category?.seoDescription ?? ""} /></Field>
        </div>
        <CategoryFilterEditor key={String(category?.updatedAt ?? "new")} categoryId={category ? String(category._id) : undefined} initial={category?.filterSettings} />
        <MediaUpload initialValue={category?.image ?? ""} />
      </>
    );
  }
  return (
    <>
      <PageHeading
        title="دسته‌بندی‌ها"
        description="ساختار فروشگاه را بسازید؛ تصاویر و دسته‌های جدید به‌صورت خودکار در ویترین نمایش داده می‌شوند."
        action={
          <Badge>{categories.length.toLocaleString("fa-IR")} دسته‌بندی</Badge>
        }
      />
      <details data-mentor="create" className="admin-panel mb-6">
        <summary className="flex items-center gap-2 font-bold text-primary">
          <Plus className="size-5" />
          افزودن دسته‌بندی جدید
          <ChevronDown className="mr-auto size-4" />
        </summary>
        <ActionForm
          mentorId="category" action={saveCategory}
          label="ایجاد دسته‌بندی"
          className="mt-6"
        >
          {fields()}
        </ActionForm>
      </details>
      {categories.length === 0 ? (
        <EmptyState text="اولین دسته‌بندی فروشگاه را ایجاد کنید." />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {categories.map((category) => (
            <details data-mentor-record={String(category._id)}
              key={String(category._id)}
              className="admin-panel group"
            >
              <summary className="flex items-center gap-4">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/5">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt=""
                      className="size-full object-contain p-1"
                    />
                  ) : (
                    <Layers3 className="size-7 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{category.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {category.parentId
                      ? categories.find(
                          (c) => String(c._id) === String(category.parentId),
                        )?.name
                      : "دسته‌بندی اصلی"}{" "}
                    ·{" "}
                    {(
                      productCounts.get(String(category._id)) ?? 0
                    ).toLocaleString("fa-IR")}{" "}
                    محصول مستقیم
                  </p>
                </div>
                <ChevronDown className="size-4 text-muted-foreground group-open:rotate-180" />
              </summary>
              <div className="mt-5 border-t border-border pt-5">
                <Link
                  href={`/category/${category.slug}`}
                  className="mb-4 inline-block text-xs text-primary"
                  target="_blank"
                >
                  مشاهده صفحه دسته‌بندی ↗
                </Link>
                <Link href={`/admin/products?category=${encodeURIComponent(category.slug)}`} className="mb-4 ms-4 inline-block text-xs text-primary">مدیریت محصولات این دسته و زیرمجموعه‌ها</Link>
                <p className="mb-4 text-xs leading-6 text-muted-foreground">محصول باید به این دسته یا یکی از زیرمجموعه‌های آن اختصاص داده شود. انتخاب دسته والد، محصول را در همه زیرمجموعه‌ها نمایش نمی‌دهد.</p>
                <ActionForm mentorId="category" action={saveCategory}>
                  {fields(category)}
                </ActionForm>
                <ActionForm
                  mentorId="category-delete" action={deleteCategory}
                  label="حذف دسته‌بندی"
                  confirm="این دسته‌بندی حذف شود؟"
                  className="mt-4"
                >
                  <input type="hidden" name="id" value={String(category._id)} />
                </ActionForm>
              </div>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
