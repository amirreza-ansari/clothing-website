import BlogNav from "@/components/admin/blog/BlogNav";
import ActionForm from "@/components/admin/ActionForm";
import { getBlogCategories } from "@/lib/blog/data";
import { saveBlogCategory } from "@/app/admin/blog-actions";
export default async function Page() {
  const categories = await getBlogCategories();
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">دسته‌بندی‌های وبلاگ</h1>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section data-mentor="create" className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-4 font-bold">دسته جدید</h2>
          <ActionForm mentorId="blog-category" action={saveBlogCategory} label="افزودن دسته">
            <label className="block text-xs">
              نام دسته
              <input name="name" required maxLength={100} />
            </label>
            <label className="block text-xs">
              نامک
              <input name="slug" dir="ltr" required maxLength={120} />
            </label>
          </ActionForm>
        </section>
        <div className="space-y-4">
          {categories.map((c) => (
            <section data-mentor-record={c.id}
              key={c.id}
              className="space-y-4 rounded-2xl border border-border bg-card p-5"
            >
              <ActionForm mentorId="blog-category" action={saveBlogCategory}>
                <input type="hidden" name="id" value={c.id} />
                <label className="block text-xs">
                  نام دسته
                  <input name="name" defaultValue={c.name} required />
                </label>
                <label className="block text-xs">
                  نامک
                  <input name="slug" dir="ltr" defaultValue={c.slug} required />
                </label>
              </ActionForm>
              <ActionForm
                mentorId="blog-category" action={saveBlogCategory}
                label="حذف دسته"
                confirm="دسته‌بندی حذف شود؟"
              >
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="delete" value="yes" />
              </ActionForm>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
