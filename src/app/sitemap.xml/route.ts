import { sitemapInventory, sitemapPage } from "@/lib/sitemap-data";
import { SITEMAP_PAGE_SIZE, sitemapXml, sitemapIndexXml } from "@/lib/sitemap-xml";
import { absoluteUrl } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" };
  if (process.env.DEPLOYMENT_ENV !== "production") return new Response(sitemapXml([]), { headers });
  const inventory = await sitemapInventory();
  const xml = inventory.total <= SITEMAP_PAGE_SIZE
    ? sitemapXml(await sitemapPage(inventory, 0))
    : sitemapIndexXml(Array.from({ length: Math.ceil(inventory.total / SITEMAP_PAGE_SIZE) }, (_, i) => absoluteUrl(`/sitemaps/${i}.xml`)));
  return new Response(xml, { headers });
}
