import Link from "next/link";
import { PageHeading } from "@/components/admin/AdminUI";
import ContentEditor from "@/components/admin/ContentEditor";
import { getSiteContent } from "@/lib/site-content";
export default async function ContentPage() {
  const content = await getSiteContent();
  return (
    <>
      <PageHeading
        title="ویترین و محتوای سایت"
        description="از بنر اول تا آخرین پیوند؛ ظاهر و محتوای فروشگاه را از اینجا مدیریت کنید."
        action={
          <Link className="admin-secondary" href="/" target="_blank">
            مشاهده فروشگاه ↗
          </Link>
        }
      />
      <ContentEditor content={content} />
    </>
  );
}
