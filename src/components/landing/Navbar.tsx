import { getCurrentUser } from "@/lib/auth";
import { getSiteContent } from "@/lib/site-content";
import NavbarClient from "./NavbarClient";

export default async function Navbar() {
  const [user, content] = await Promise.all([getCurrentUser(), getSiteContent()]);

  return <NavbarClient storeName={content.storeName} tagline={content.tagline} announcement={content.announcement} navigation={content.navigation} user={user} favoriteCount={user?.favoriteCount ?? 0} />;
}
