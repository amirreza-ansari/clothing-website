import { notFound } from "next/navigation";
import { isAdminRequest } from "@/lib/admin-auth";
import {
  findAdminPost,
  getBlogCategories,
  getBlogSettings,
} from "@/lib/blog/data";
import ArticleView from "@/components/blog/ArticleView";
export const metadata = {
  title: "پیش‌نمایش مقاله",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdminRequest())) notFound();
  const post = await findAdminPost((await params).id);
  if (!post) notFound();
  const [settings, categories] = await Promise.all([
    getBlogSettings(),
    getBlogCategories(),
  ]);
  return (
    <>
      <p className="mb-5 rounded-xl bg-orange-500/10 p-4 text-sm">
        پیش‌نمایش خصوصی نسخه ذخیره‌شده؛ این صفحه در سایت منتشر نمی‌شود.
      </p>
      <ArticleView
        post={post}
        settings={settings}
        categories={categories}
        popular={[]}
        preview
      />
    </>
  );
}
