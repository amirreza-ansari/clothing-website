import { normalizePersian } from "./contracts";

/** Preserve the distinction between packaging and post-paid carriage fees. */
export function shippingFaqAnswer(message: string, faqs: { question: string; answer: string }[]): string | null {
  const text = normalizePersian(message);
  if (!/(ارسال|تیپاکس|پست|بستهبندی|بسته بندی)/u.test(text)
    || !/(هزینه|کرایه|قیمت|چقدر|محاسبه|رایگان|پس.?کرایه)/u.test(text)) return null;
  const faq = faqs.find(item => {
    const question = normalizePersian(item.question);
    return question.includes("هزینه") && question.includes("ارسال");
  });
  // Oversized/custom FAQ content still goes through the ordinary bounded path.
  return faq && faq.answer.length <= 1600 ? faq.answer : null;
}
