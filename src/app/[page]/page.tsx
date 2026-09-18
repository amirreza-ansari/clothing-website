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
  return {
    title: entry ? `${entry.title} | ${content.storeName}` : "صفحه یافت نشد",
  };
}
export default async function StorePage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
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
