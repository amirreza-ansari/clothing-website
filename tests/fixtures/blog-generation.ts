import type { BlogGenerationRequest } from "../../src/types/blog-generation";
import type { GenerationProduct } from "../../src/lib/blog/generation-contract";
export const generationProduct: GenerationProduct = {
  id: "64b000000000000000000001", version: "2026-09-19T10:00:00.000Z",
  name: "لپ‌تاپ ایسوس آزمایشی", slug: "test-laptop", brand: "ASUS", category: "لپ‌تاپ",
  specs: [{ label: "رم", value: "۱۶ گیگابایت" }, { label: "حافظه", value: "۵۱۲ گیگابایت" }],
  warranty: "۱۸ ماه", images: ["/images/hero/laptop-2026.png"],
};
export const generationRequest: BlogGenerationRequest = {
  productId: generationProduct.id, productVersion: generationProduct.version,
  idempotencyKey: "1ad89b2f-2017-4bd4-9a23-672e8dffdc31", notes: "برای دانشجویان",
  sources: [{ title: "مشخصات سازنده", url: "https://example.com/specs", excerpt: "این محصول دارای حافظه رم ۱۶ گیگابایتی است." }],
};
export function articleFixture(product = generationProduct) {
  const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  return {
    title: "راهنمای انتخاب لپ‌تاپ برای کارهای روزمره", slug: "practical-laptop-guide", summary: "بررسی مشخصات و کاربردهای لپ‌تاپ برای انتخاب آگاهانه",
    categoryId: "", tags: ["لپ‌تاپ", "راهنمای خرید", "دانشجویی"], coverAlt: product.name,
    seoTitle: "راهنمای خرید لپ‌تاپ و بررسی کاربردهای روزمره", seoDescription: "با مشخصات، کاربردها و محدودیت‌های این لپ‌تاپ آشنا شوید و با توجه به نیاز خود انتخاب آگاهانه‌تری داشته باشید.",
    warnings: ["کارایی واقعی به نرم‌افزار و شرایط استفاده وابسته است."], evidence: [],
    body: { type: "doc", content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "آشنایی با محصول" }] },
      paragraph("برای انتخاب آگاهانه باید نیازهای روزمره خود را بررسی کنید و مشخصات ثبت‌شده محصول را با آن‌ها بسنجید. ".repeat(25)),
      { type: "image", attrs: { src: product.images[0], alt: product.name, title: "تصویر محصول از گالری فروشگاه" } },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "مشخصات فنی" }] },
      { type: "table", content: product.specs.map((s) => ({ type: "tableRow", content: [
        { type: "tableCell", content: [paragraph(s.label)] }, { type: "tableCell", content: [paragraph(s.value)] },
      ] })) },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "انتخاب بر اساس نیاز" }] },
      paragraph("برای تصمیم نهایی، مشخصات ثبت‌شده و نیازهای نرم‌افزاری خود را مقایسه کنید."),
      { type: "productCard", attrs: { productId: product.id } },
      { type: "paragraph", content: [{ type: "text", text: "مشاهده محصول", marks: [{ type: "link", attrs: { href: `/product/${product.slug}` } }] }] },
    ] },
  };
}

export function compactArticleFixture() {
  const { body, ...metadata } = articleFixture();
  void body;
  return {
    ...metadata,
    introduction: ["راهنمای انتخاب این لپ‌تاپ بر اساس مشخصات ثبت‌شده و نیازهای روزمره تهیه شده است."],
    sections: ["کاربردهای روزمره", "مزایا و محدودیت‌ها", "نکات انتخاب"].map((heading) => ({
      heading,
      paragraphs: ["برای انتخاب آگاهانه باید نیازهای روزمره خود را بررسی کنید و مشخصات ثبت‌شده محصول را با آن‌ها بسنجید. ".repeat(8)],
      bullets: ["مشخصات مورد نیاز نرم‌افزارهای خود را بررسی کنید."],
    })),
    faqs: ["آیا برای مطالعه مناسب است؟", "چه مشخصاتی ثبت شده است؟", "قبل از خرید چه مواردی بررسی شود؟"].map((question) => ({
      question, answer: "برای تصمیم‌گیری، مشخصات ثبت‌شده را با نیاز خود مقایسه کنید و موارد نامشخص را از فروشنده بپرسید.",
    })),
    conclusion: "انتخاب نهایی به نیازهای شما و تطبیق مشخصات ثبت‌شده با نرم‌افزارهای مورد استفاده بستگی دارد.",
  };
}
