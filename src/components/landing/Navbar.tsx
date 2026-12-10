import { getCurrentUser } from "@/lib/auth";
import { getSiteContent } from "@/lib/site-content";
import { getAboutCopy } from "@/lib/about-content";
import type { CategoryTree } from "@/types/category";
import NavbarClient from "./NavbarClient";

export default async function Navbar({ categories }: { categories?: CategoryTree[] } = {}) {
  const [user, content] = await Promise.all([getCurrentUser(), getSiteContent()]);
  const navigation = [
    ...content.navigation.filter(link => !/^\/about\/?(?:[?#].*)?$/.test(link.href)),
    ...(getAboutCopy(content) ? [{ label: "درباره ما", href: "/about" }] : []),
  ];

  return <NavbarClient categories={categories} storeName={content.storeName} tagline={content.tagline} announcement={content.announcement} navigation={navigation} user={user} favoriteCount={user?.favoriteCount ?? 0} />;
}
