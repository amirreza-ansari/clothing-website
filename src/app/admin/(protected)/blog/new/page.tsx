import BlogNav from "@/components/admin/blog/BlogNav";
import PostEditor from "@/components/admin/blog/PostEditor";
import { getBlogCategories } from "@/lib/blog/data";
export default async function Page() {
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">مقاله جدید</h1>
      <PostEditor categories={await getBlogCategories()} />
    </>
  );
}
