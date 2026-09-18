import Link from "next/link";
export default function BlogNav() {
  return (
    <nav aria-label="مدیریت وبلاگ" className="mb-6 flex flex-wrap gap-2">
      {[
        ["/admin/blog", "مقاله‌ها"],
        ["/admin/blog/new", "مقاله جدید"],
        ["/admin/blog/categories", "دسته‌بندی‌ها"],
        ["/admin/blog/comments", "دیدگاه‌ها"],
        ["/admin/blog/settings", "چیدمان و تنظیمات"],
      ].map(([href, label]) => (
        <Link key={href} href={href} className="admin-secondary">
          {label}
        </Link>
      ))}
    </nav>
  );
}
