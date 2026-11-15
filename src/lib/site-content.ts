import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { SiteContentModel } from "@/models/SiteContent";
import { defaultSiteContent } from "@/lib/site-defaults";
import { normalizeImageOptimizationSettings } from "@/lib/image-optimization-settings";
import { rebrandDisplayContent } from "@/lib/site-branding";
import { withAboutContent } from "@/lib/about-content";
import { withContactContent } from "@/lib/contact-content";
export const getSiteContent = cache(async () => {
  if (!process.env.MONGODB_URI) return defaultSiteContent;
  await connectDB();
  const stored = await SiteContentModel.findOne({ _id: "storefront" }).lean();
  return stored
    ? withContactContent(withAboutContent(rebrandDisplayContent({
        ...defaultSiteContent,
        ...stored.content,
        imageOptimization: normalizeImageOptimizationSettings(stored.content.imageOptimization),
      })))
    : defaultSiteContent;
});
