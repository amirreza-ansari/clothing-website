import type { FooterContent, SiteContent } from "@/types/site-content";
import { aboutFooterLinks } from "@/lib/about-content";
import { normalizeBranchPhone } from "@/lib/contact-content";

export const defaultFooterTrustUrl = "https://trustseal.enamad.ir/?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R";

/** Only seed legacy content. An explicitly saved empty list must stay empty. */
export function getFooterContent(content: SiteContent, supportPhone = ""): FooterContent {
  if (content.footer) return content.footer;
  const numbers = [content.phone.trim() || supportPhone.trim(), "07152739175"]
    .map(normalizeBranchPhone)
    .filter(number => /^\+?[0-9]{8,15}$/.test(number));
  return {
    phones: [...new Set(numbers)].map(number => ({ number, label: "تماس با فروشگاه" })),
    links: aboutFooterLinks(content).map(link => ({ ...link })),
    linksTitle: "دسترسی سریع",
    contactTitle: "ارتباط با فروشگاه",
    contactLinkLabel: "تماس با ما و نشانی شعبه‌ها",
    contactLinkHref: "/support",
    logoImage: "",
    logoHref: "/",
    trustTitle: "نماد اعتماد الکترونیکی",
    trustImage: "/images/enamad-icon.png?id=7870012&Code=JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R",
    trustAlt: "نماد اعتماد الکترونیکی (اینماد)",
    trustCode: "JTHjnFUSjtxXcytUJdcQcW24gjMOOC3R",
    showTrust: true,
    copyright: "© {year} تمامی حقوق برای {storeName} محفوظ است.",
  };
}

export function withFooterContent(content: SiteContent, supportPhone = ""): SiteContent & { footer: FooterContent } {
  return {
    ...content,
    footer: getFooterContent(content, supportPhone),
    enamadUrl: content.footer ? content.enamadUrl : content.enamadUrl || defaultFooterTrustUrl,
  };
}

export function footerCopyright(template: string, storeName: string, date = new Date()): string {
  const year = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(date);
  return template.replace(/\{year\}|\{storeName\}/g, token => token === "{year}" ? year : storeName);
}
