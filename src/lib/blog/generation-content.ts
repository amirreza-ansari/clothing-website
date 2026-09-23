import { AdminInputError } from "@/lib/admin-validation";
import type { BlogNode } from "@/types/blog";
import { field } from "./content";
import { record, type GenerationProduct } from "./generation-contract";

const text = (value: unknown, max = 6000) => field(value, max, true);
const paragraph = (value: string): BlogNode => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const heading = (value: string, level = 2): BlogNode => ({ type: "heading", attrs: { level }, content: [{ type: "text", text: value }] });

function list(value: unknown, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max)
    throw new AdminInputError("بخش‌های مقاله کامل یا معتبر نیستند.");
  return value;
}

function paragraphs(value: unknown, max: number): BlogNode[] {
  // Providers sometimes use a single string for a one-paragraph array.
  // This carries exactly the same content and needs no paid repair request.
  return list(typeof value === "string" ? [value] : value, 1, max).map((p) => paragraph(text(p)));
}

/** Ask the model only for prose. Build verbose editor markup and catalog facts locally. */
export function assembleGeneratedArticle(raw: unknown, product: GenerationProduct) {
  if (!record(raw)) throw new AdminInputError("پاسخ مدل ساختار معتبر ندارد.");
  const content = paragraphs(raw.introduction, 2);
  const images = [...new Set(product.images)].slice(0, 2);
  const image = (src: string): BlogNode => ({ type: "image", attrs: {
    src, alt: product.name.slice(0, 250), title: `تصویر ${product.name} از گالری لپ ایران`.slice(0, 500),
  } });
  if (images[0]) content.push(image(images[0]));
  if (product.specs.length) {
    content.push(heading(`مشخصات فنی ${product.name}`), {
      type: "table", content: [
        { type: "tableRow", content: ["ویژگی", "مشخصات ثبت‌شده"].map((value) => ({ type: "tableHeader", content: [paragraph(value)] })) },
        ...product.specs.map((spec) => ({ type: "tableRow", content: [spec.label, spec.value].map((value) => ({ type: "tableCell", content: [paragraph(value)] })) })),
      ],
    });
  }
  for (const section of list(raw.sections, 3, 6)) {
    if (!record(section)) throw new AdminInputError("بخش مقاله معتبر نیست.");
    content.push(heading(text(section.heading, 180)));
    content.push(...paragraphs(section.paragraphs, 3));
    if (section.bullets !== undefined) {
      const items = list(section.bullets, 0, 6);
      if (items.length) content.push({ type: "bulletList", content: items.map((item) => ({ type: "listItem", content: [paragraph(text(item, 1000))] })) });
    }
  }
  if (images[1]) content.push(image(images[1]));
  content.push(heading(`پرسش‌های متداول درباره ${product.name}`));
  for (const faq of list(raw.faqs, 3, 5)) {
    if (!record(faq)) throw new AdminInputError("پرسش و پاسخ مقاله معتبر نیست.");
    content.push(heading(text(faq.question, 250), 3), paragraph(text(faq.answer, 2000)));
  }
  content.push(heading("جمع‌بندی؛ آیا این محصول برای شما مناسب است؟"), paragraph(text(raw.conclusion)));
  content.push({ type: "paragraph", content: [
    { type: "text", text: "برای بررسی جزئیات و شرایط روز خرید، " },
    { type: "text", text: `${product.name} در لپ ایران`, marks: [{ type: "link", attrs: { href: `/product/${encodeURIComponent(product.slug)}` } }] },
    { type: "text", text: " را ببینید." },
  ] }, { type: "productCard", attrs: { productId: product.id } });
  return { ...raw, coverAlt: product.name.slice(0, 250), body: { type: "doc", content } };
}
