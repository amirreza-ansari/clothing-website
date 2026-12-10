import { brandLabels } from "@/lib/brand-labels";
import { defaultSupportQuestions } from "@/data/support";
import { articles } from "@/data/articles";
import type { SiteContent } from "@/types/site-content";
import { DEFAULT_IMAGE_OPTIMIZATION } from "@/lib/image-optimization-settings";
import { defaultAboutPage, defaultAboutSection } from "@/lib/about-content";
import { defaultBranches } from "@/lib/contact-content";
export const defaultSiteContent: SiteContent = {
  branches: defaultBranches.map(branch => ({ ...branch })),
  faqs: defaultSupportQuestions.map(([question, answer]) => ({
    question,
    answer,
  })),
  storeName: "لپ ایران",
  tagline: "انتخاب هوشمند، خرید آسان",
  description: "فروشگاه تخصصی لپ‌تاپ و تجهیزات کامپیوتری با ضمانت اصالت کالا",
  announcement: "جدیدترین لپ‌تاپ‌ها و تجهیزات؛ همراه شما در انتخاب بهتر",
  phone: "",
  email: "",
  address: "",
  enamadVerificationFilename: "",
  enamadUrl: "",
  hero: [
    {
      id: "laptops",
      badge: "انتخاب حرفه‌ای",
      title: "لپ‌تاپ بعدی‌ات را اینجا پیدا کن",
      subtitle: "از کلاس تا استودیو؛ مدل‌ها را بر اساس نیاز، مشخصات و بودجه‌ات مقایسه کن.",
      cta: "مشاهده محصولات",
      href: "/products",
      image: "/images/hero/laptop-2026.png",
    },
    {
      id: "gaming",
      badge: "گیمینگ",
      title: "لپ‌تاپ‌های گیمینگ",
      subtitle: "نمایشگر، گرافیک و حافظهٔ مدل‌های گیمینگ را کنار هم بررسی کن.",
      cta: "مشاهده محصولات",
      href: "/products?category=laptop-gaming",
      image: "/images/hero/gaming-laptop1.png",
    },
    {
      id: "accessories",
      badge: "لوازم جانبی",
      title: "لوازم جانبی لپ‌تاپ",
      subtitle: "راحتی، کارایی و زیبایی با محصولات باکیفیت",
      cta: "مشاهده محصولات",
      href: "/category/accessories",
      image: "/images/hero/accessories.png",
    },
  ],
  promos: [
    {
      id: "gaming",
      badge: "",
      title: "لپ‌تاپ‌های گیمینگ",
      subtitle: "قدرت واقعی را تجربه کنید",
      cta: "مشاهده محصولات",
      href: "/products?category=laptop-gaming",
      image: "/images/promo/gaming.png",
    },
    {
      id: "accessories",
      badge: "",
      title: "لوازم جانبی لپ‌تاپ",
      subtitle: "راحتی، کارایی و زیبایی",
      cta: "مشاهده محصولات",
      href: "/category/accessories",
      image: "/images/promo/accessories.png",
    },
  ],
  sections: [
    { id: "hero", title: "بنر اصلی", visible: true, limit: 10 },
    { id: "categories", title: "دسته‌بندی محصولات", visible: true, limit: 10 },
    { id: "popular", title: "محصولات منتخب لپ ایران", visible: true, limit: 10 },
    { id: "promos", title: "بنرهای تبلیغاتی", visible: true, limit: 10 },
    { id: "deals", title: "پیشنهادهای شگفت‌انگیز", visible: true, limit: 4 },
    {
      id: "bestsellers",
      title: "پرفروش‌ترین محصولات",
      visible: true,
      limit: 10,
    },
    { id: "brands", title: "برندهای محبوب", visible: true, limit: 10 },
    { id: "trust", title: "مزایای خرید", visible: true, limit: 10 },
    { ...defaultAboutSection },
  ],
  brands: ["ASUS", "Lenovo", "Apple", "MSI", "HP", "Dell", "Acer", "Razer"].map(
    (name) => ({
      name: brandLabels[name] ?? name,
      image: `/images/brands/${name.toLowerCase()}.png`,
      href: `/products?brands=${name.toLowerCase()}`,
    }),
  ),
  trust: [
    { title: "پرداخت امن", description: "با درگاه‌های معتبر بانکی" },
    { title: "پشتیبانی خرید", description: "همراه شما در انتخاب و خرید" },
    { title: "ارسال سریع", description: "ارسال به سراسر کشور" },
    {
      title: "تضمین اصالت کالا",
      description: "با گارانتی درج‌شده در صفحه محصول",
    },
  ],
  navigation: [
    { label: "صفحه اصلی", href: "/" },
    { label: "محصولات", href: "/products" },
    { label: "پیشنهاد شگفت‌انگیز", href: "/deals" },
    { label: "برندها", href: "/brands" },
    { label: "وبلاگ", href: "/blog" },
    { label: "تماس با ما", href: "/support" },
  ],
  articles: articles.map((article) => ({
    ...article,
    sections: article.sections.map((s) => ({ ...s })),
    published: true,
  })),
  pages: [{ ...defaultAboutPage }],
  imageOptimization: { ...DEFAULT_IMAGE_OPTIMIZATION },
};
