import { notFound } from "next/navigation";
import BlogNav from "@/components/admin/blog/BlogNav";
import PostEditor from "@/components/admin/blog/PostEditor";
import { findAdminPost, getBlogCategories } from "@/lib/blog/data";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [post, categories] = await Promise.all([
    findAdminPost((await params).id),
    getBlogCategories(),
  ]);
  if (!post) notFound();
  return (
    <>
      <BlogNav />
      <h1 className="mb-6 text-2xl font-black">ویرایش مقاله</h1>
      <PostEditor
        key={`${post.id}-${post.updatedAt}`}
        post={post}
        categories={categories}
      />
    </>
  );
}
