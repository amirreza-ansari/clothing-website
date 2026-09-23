import { sitemapInventory, sitemapPage } from "@/lib/sitemap-data";
import { SITEMAP_PAGE_SIZE, sitemapXml } from "@/lib/sitemap-xml";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page: name } = await params;
  if (process.env.DEPLOYMENT_ENV !== "production" || !/^(0|[1-9][0-9]*)\.xml$/.test(name)) return new Response(null, { status: 404 });
  const page = Number(name.slice(0, -4));
  if (!Number.isSafeInteger(page)) return new Response(null, { status: 404 });
  const inventory = await sitemapInventory();
  if (page >= Math.ceil(inventory.total / SITEMAP_PAGE_SIZE)) return new Response(null, { status: 404 });
  return new Response(sitemapXml(await sitemapPage(inventory, page)), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" } });
}
