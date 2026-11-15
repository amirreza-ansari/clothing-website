import type { SiteContent, BannerContent, FooterContent } from "@/types/site-content";
import {
  AdminInputError,
  textField,
  safeLink,
  numberField,
  slugField,
} from "@/lib/admin-validation";
import { defaultSiteContent } from "@/lib/site-defaults";
import { withAboutSection } from "@/lib/about-content";
import { validateEnamadFilename, validateEnamadUrl } from "@/lib/enamad";
import { isBranchLocation, normalizeBranchPhone } from "@/lib/contact-content";
type Row = Record<string, unknown>;
function object(value: unknown): Row {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AdminInputError("ساختار اطلاعات معتبر نیست.");
  return value as Row;
}
function list(value: unknown, max: number): Row[] {
  if (!Array.isArray(value) || value.length > max)
    throw new AdminInputError("تعداد موارد بیش از حد مجاز است.");
  return value.map(object);
}
function boolean(value: unknown) {
  if (typeof value !== "boolean")
    throw new AdminInputError("وضعیت معتبر نیست.");
  return value;
}
function unique(values: string[]) {
  if (new Set(values).size !== values.length)
    throw new AdminInputError("نامک یا شناسه تکراری است.");
}
function validateFooter(value: unknown): FooterContent {
  const v = object(value);
  const phones = list(v.phones, 20).map(row => {
    const number = normalizeBranchPhone(textField(row.number, "شماره تلفن پایین صفحه", 40));
    if (!/^\+?[0-9]{8,15}$/.test(number))
      throw new AdminInputError("شماره تلفن پایین صفحه باید شامل ۸ تا ۱۵ رقم باشد.");
    return { number, label: textField(row.label, "عنوان شماره تلفن", 80, false) };
  });
  if (new Set(phones.map(phone => phone.number)).size !== phones.length)
    throw new AdminInputError("شماره تلفن تکراری است.");
  return {
    phones,
    links: list(v.links, 30).map(row => {
      const href = safeLink(row.href);
      if (!href) throw new AdminInputError("نشانی پیوند پایین صفحه را وارد کنید.");
      return { label: textField(row.label, "عنوان پیوند", 80), href };
    }),
    linksTitle: textField(v.linksTitle, "عنوان پیوندها", 100, false),
    contactTitle: textField(v.contactTitle, "عنوان اطلاعات تماس", 100, false),
    contactLinkLabel: textField(v.contactLinkLabel, "متن پیوند تماس", 100, false),
    contactLinkHref: safeLink(v.contactLinkHref),
    logoImage: safeLink(v.logoImage, true),
    logoHref: safeLink(v.logoHref),
    trustTitle: textField(v.trustTitle, "عنوان نشان اعتماد", 100, false),
    trustImage: safeLink(v.trustImage, true),
    trustAlt: textField(v.trustAlt, "توضیح تصویر نشان", 200, false),
    trustCode: textField(v.trustCode, "کد نشان اعتماد", 200, false),
    showTrust: boolean(v.showTrust),
    copyright: textField(v.copyright, "متن حقوق فروشگاه", 500, false),
  };
}
export function validateSiteSection(
  scope: string,
  value: unknown,
): Partial<SiteContent> {
  if (scope === "branches") {
    const branches = list(value, 20).map(v => {
      const phone = normalizeBranchPhone(textField(v.phone, "تلفن شعبه", 40));
      if (!/^\+?[0-9]{8,15}$/.test(phone))
        throw new AdminInputError("تلفن شعبه باید شامل ۸ تا ۱۵ رقم باشد.");
      if (v.location != null && !isBranchLocation(v.location))
        throw new AdminInputError("موقعیت شعبه معتبر نیست. نقطه‌ای روی نقشه انتخاب کنید.");
      return {
        id: slugField(v.id),
        name: textField(v.name, "نام شعبه", 80),
        province: textField(v.province, "استان", 80),
        city: textField(v.city, "شهر یا منطقه", 80),
        address: textField(v.address, "نشانی شعبه", 500),
        phone,
        ...(v.location === undefined ? {} : {
          location: v.location === null ? null : {
            latitude: v.location.latitude,
            longitude: v.location.longitude,
          },
        }),
      };
    });
    unique(branches.map(branch => branch.id));
    return { branches };
  }
  if (scope === "settings") {
    const v = object(value);
    const phone = normalizeBranchPhone(textField(v.phone, "تلفن", 40, false));
    const email = textField(v.email, "ایمیل", 200, false);
    if (phone && !/^\+?[0-9]{8,15}$/.test(phone))
      throw new AdminInputError("تلفن را با ۸ تا ۱۵ رقم وارد کنید.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new AdminInputError("ایمیل معتبر نیست.");
    const imageOptimization = object(v.imageOptimization ?? {});
    const maxLongEdge = numberField(
      imageOptimization.maxLongEdge ?? 2048,
      "حداکثر ضلع تصویر",
      512,
      4096,
    );
    const quality = numberField(
      imageOptimization.quality ?? 82,
      "کیفیت تصویر",
      60,
      95,
    );
    const targetBytes = numberField(
      imageOptimization.targetBytes ?? 300 * 1024,
      "حداکثر حجم تصویر",
      100 * 1024,
      1024 * 1024,
    );
    return {
      ...(v.footer === undefined ? {} : { footer: validateFooter(v.footer) }),
      storeName: textField(v.storeName, "نام فروشگاه", 80),
      tagline: textField(v.tagline, "شعار", 150, false),
      description: textField(v.description, "توضیحات", 1000, false),
      announcement: textField(v.announcement, "اعلان", 300, false),
      phone,
      email,
      address: textField(v.address, "آدرس", 500, false),
      enamadVerificationFilename: validateEnamadFilename(v.enamadVerificationFilename),
      enamadUrl: validateEnamadUrl(v.enamadUrl),
      imageOptimization: { maxLongEdge, quality, targetBytes },
    };
  }
  if (scope === "hero" || scope === "promos") {
    const rows: BannerContent[] = list(value, 12).map((v) => ({
      id: textField(v.id, "شناسه", 80),
      title: textField(v.title, "عنوان", 150),
      subtitle: textField(v.subtitle, "توضیح", 500, false),
      badge: textField(v.badge, "برچسب", 60, false),
      cta: textField(v.cta, "متن دکمه", 80),
      href: safeLink(v.href) || "/products",
      image: safeLink(v.image, true),
    }));
    unique(rows.map((v) => v.id));
    return { [scope]: rows };
  }
  if (scope === "sections") {
    const rows = list(value, defaultSiteContent.sections.length).map((v) => ({
      id: textField(v.id, "بخش", 40),
      title: textField(v.title, "عنوان", 150),
      visible: boolean(v.visible),
      limit: numberField(v.limit, "تعداد محصولات", 1, 20),
    }));
    if (
      defaultSiteContent.sections.filter(s => s.id !== "about").some(s => !rows.some(v => v.id === s.id)) ||
      rows.some((v) => !defaultSiteContent.sections.some((s) => s.id === v.id))
    )
      throw new AdminInputError("بخش‌های صفحه اصلی معتبر نیستند.");
    unique(rows.map((v) => v.id));
    return { sections: withAboutSection(rows) };
  }
  if (scope === "brands")
    return {
      brands: list(value, 30).map((v) => ({
        name: textField(v.name, "نام برند", 80),
        image: safeLink(v.image, true),
        href: safeLink(v.href) || "/products",
      })),
    };
  if (scope === "faqs")
    return {
      faqs: list(value, 40).map((v) => ({
        question: textField(v.question, "پرسش", 300),
        answer: textField(v.answer, "پاسخ", 5000),
      })),
    };
  if (scope === "trust")
    return {
      trust: list(value, 8).map((v) => ({
        title: textField(v.title, "عنوان", 100),
        description: textField(v.description, "توضیح", 300),
      })),
    };
  if (scope === "navigation")
    return {
      navigation: list(value, 20).map((v) => ({
        label: textField(v.label, "عنوان پیوند", 80),
        href: safeLink(v.href) || "/",
      })),
    };
  if (scope === "pages") {
    const reserved = new Set([
      "admin",
      "api",
      "products",
      "product",
      "category",
      "blog",
      "support",
      "cart",
      "checkout",
      "login",
      "signup",
      "brands",
      "deals",
      "favorites",
    ]);
    const rows = list(value, 30).map((v) => ({
      slug: slugField(v.slug),
      title: textField(v.title, "عنوان", 150),
      text: textField(v.text, "متن صفحه", 30000),
      published: boolean(v.published),
    }));
    if (rows.some((v) => reserved.has(v.slug)))
      throw new AdminInputError(
        "این نامک به یکی از بخش‌های اصلی فروشگاه اختصاص دارد.",
      );
    unique(rows.map((v) => v.slug));
    return { pages: rows };
  }
  if (scope === "articles") {
    const rows = list(value, 100).map((v) => ({
      slug: slugField(v.slug),
      title: textField(v.title, "عنوان", 150),
      summary: textField(v.summary, "خلاصه", 1000),
      published: boolean(v.published),
      sections: list(v.sections, 30).map((s) => ({
        title: textField(s.title, "عنوان بخش", 150),
        text: textField(s.text, "متن", 30000),
      })),
    }));
    if (rows.some((v) => !v.sections.length))
      throw new AdminInputError("مقاله باید حداقل یک بخش داشته باشد.");
    unique(rows.map((v) => v.slug));
    return { articles: rows };
  }
  throw new AdminInputError("بخش انتخاب‌شده معتبر نیست.");
}
