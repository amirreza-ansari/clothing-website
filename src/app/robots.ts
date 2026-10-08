import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  if (process.env.DEPLOYMENT_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  // Private storefront pages send X-Robots-Tag: noindex, nofollow. They must
  // remain crawlable so Google can see that directive instead of reporting
  // them only as "Blocked by robots.txt".
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${siteOrigin()}/sitemap.xml` };
}
