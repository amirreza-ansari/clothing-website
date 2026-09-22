import BlogNav from "@/components/admin/blog/BlogNav";
import BlogSettingsForm from "@/components/admin/blog/BlogSettingsForm";
import { getBlogSettings } from "@/lib/blog/data";
import { connectDB } from "@/lib/db";
import { BlogPostModel } from "@/models/Blog";
import { publicPost } from "@/lib/blog/content";
export default async function Page() {
  await connectDB();
  const [settings, posts] = await Promise.all([
    getBlogSettings(),
    BlogPostModel.find({ status: { $ne: "trash" } })
      .select("title status publishAt")
      .sort({ title: 1 })
      .lean(),
  ]);
  return (
    <>
      <BlogNav />
      <h1 data-mentor="page-heading" className="mb-6 text-2xl font-black">چیدمان و تنظیمات وبلاگ</h1>
      <BlogSettingsForm
        settings={settings}
        posts={posts.map((p) => ({
          id: String(p._id),
          title: String(p.title),
          published: publicPost({
            status: p.status,
            publishAt: p.publishAt?.toISOString() ?? "",
          }),
        }))}
      />
    </>
  );
}
