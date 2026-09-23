import { decodePageSegment } from "@/lib/seo";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ContentPage from "@/components/content/ContentPage";
import { getSiteContent } from "@/lib/site-content";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  const content = await getSiteContent();
  const entry = content.pages.find((p) => p.slug === page && p.published);
  if (!entry) notFound();
  return pageMetadata({ title: `${entry.title} | لپ ایران`, description: entry.text.replace(/\s+/g, " ").slice(0, 300), path: `/${encodeURIComponent(page)}` });
}
export default async function StorePage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page: encodedSegment } = await params;
  const page = decodePageSegment(encodedSegment);
  if (page === null) notFound();
  const entry = (await getSiteContent()).pages.find(
    (p) => p.slug === page && p.published,
  );
  if (!entry) notFound();
  return (
    <ContentPage title={entry.title} description="">
      <article className="max-w-4xl whitespace-pre-wrap rounded-2xl border border-border bg-card p-6 leading-9 sm:p-10">
        {entry.text}
      </article>
    </ContentPage>
  );
}
