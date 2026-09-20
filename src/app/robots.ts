import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  if (process.env.DEPLOYMENT_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/checkout", "/cart", "/login", "/signup", "/favorites"] }, sitemap: `${siteOrigin()}/sitemap.xml` };
}
