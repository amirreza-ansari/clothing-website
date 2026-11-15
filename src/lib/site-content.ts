import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { SiteContentModel } from "@/models/SiteContent";
import { defaultSiteContent } from "@/lib/site-defaults";
import { normalizeImageOptimizationSettings } from "@/lib/image-optimization-settings";
import { rebrandDisplayContent } from "@/lib/site-branding";
import { withAboutContent } from "@/lib/about-content";
import { withContactContent } from "@/lib/contact-content";
import { withFooterContent } from "@/lib/footer-content";
export const getSiteContent = cache(async () => {
  if (!process.env.MONGODB_URI) return withFooterContent(defaultSiteContent, process.env.SUPPORT_PHONE);
  await connectDB();
  const stored = await SiteContentModel.findOne({ _id: "storefront" }).lean();
  const content = stored
    ? withContactContent(withAboutContent(rebrandDisplayContent({
        ...defaultSiteContent,
        ...stored.content,
        imageOptimization: normalizeImageOptimizationSettings(stored.content.imageOptimization),
      })))
    : defaultSiteContent;
  return withFooterContent(content, process.env.SUPPORT_PHONE);
});
