import type { HomeSection, SiteContent } from "@/types/site-content";

export const defaultAboutPage: SiteContent["pages"][number] = {
  slug: "about",
  title: "درباره لپ ایران",
  text: "فناوری وقتی ارزشمند است که با نیاز شما همراه شود. در لپ ایران، دنیای لپ‌تاپ، سخت‌افزار و لوازم جانبی را کنار هم آورده‌ایم تا انتخاب بعدی‌تان را آگاهانه‌تر انجام دهید.\n\nپشت هر انتخاب، یک نیاز متفاوت است؛ از یادگیری و کار روزمره تا ساختن، طراحی و بازی. ما در لپ ایران به همین تفاوت‌ها توجه داریم و فضایی برای شناخت محصولات و بررسی مشخصات آن‌ها فراهم کرده‌ایم.\n\nبا مرور مشخصات فنی، خواندن راهنماهای خرید و بررسی شرایط هر محصول، می‌توانید گزینه‌ای متناسب با نیاز و بودجه خود پیدا کنید. هر جا پرسشی داشتید، مسیر ارتباط با پشتیبانی در دسترس شماست.",
  published: true,
};

export const defaultAboutSection: HomeSection = {
  id: "about", title: "کمی نزدیک‌تر به لپ ایران", visible: true, limit: 1,
};

/** Upgrade saved layouts without overwriting ordering or visibility choices. */
export function withAboutSection(sections: HomeSection[]): HomeSection[] {
  if (sections.some(section => section.id === "about")) return sections;
  const result = [...sections];
  const trustIndex = result.findIndex(section => section.id === "trust");
  result.splice(trustIndex < 0 ? result.length : trustIndex + 1, 0, { ...defaultAboutSection });
  return result;
}

export function withAboutContent(content: SiteContent): SiteContent {
  return {
    ...content,
    sections: withAboutSection(content.sections),
    pages: content.pages.some(page => page.slug === "about")
      ? content.pages : [...content.pages, { ...defaultAboutPage }],
  };
}

export function getAboutCopy(content: Pick<SiteContent, "pages">) {
  const page = content.pages.find(entry => entry.slug === "about");
  if (!page?.published) return null;
  const [introduction = "", ...story] = page.text.trim().split(/\r?\n\s*\r?\n/).filter(Boolean);
  return { title: page.title, introduction, story };
}

export function aboutFooterLinks(content: Pick<SiteContent, "pages" | "navigation">) {
  const published = Boolean(getAboutCopy(content));
  let found = false;
  const links = content.navigation.filter(link => {
    if (!/^\/about\/?(?:[?#].*)?$/.test(link.href)) return true;
    if (!published || found) return false;
    found = true;
    return true;
  });
  return published && !found ? [...links, { label: "درباره لپ ایران", href: "/about" }] : links;
}
