import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { SiteContentModel } from "@/models/SiteContent";
import { defaultSiteContent } from "@/lib/site-defaults";
export const getSiteContent = cache(async () => {
  if (!process.env.MONGODB_URI) return defaultSiteContent;
  await connectDB();
  const stored = await SiteContentModel.findOne({ _id: "storefront" }).lean();
  return stored
    ? { ...defaultSiteContent, ...stored.content }
    : defaultSiteContent;
});
