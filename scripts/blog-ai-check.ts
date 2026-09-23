import { loadEnvConfig } from "@next/env";
import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { generateArticle, generationConfig, GenerationFailure } from "../src/lib/blog/generation-provider";
import { validateGeneratedArticle, type GenerationProduct } from "../src/lib/blog/generation-contract";
import { plainText } from "../src/lib/blog/content";

async function main() {
  loadEnvConfig(process.cwd(), true);
  if (!process.argv.includes("--live")) throw new Error("Pass --live to authorize one bounded paid request. No database writes are made.");
  process.env.BLOG_AI_ENABLED = "true";
  const product: GenerationProduct = {
    id: "64b000000000000000000001", version: new Date().toISOString(),
    name: "لپ‌تاپ نمونه برای بررسی نگارش", slug: "editorial-test-laptop", brand: "ASUS", category: "لپ‌تاپ",
    specs: [{ label: "پردازنده", value: "Intel Core i5-1235U" }, { label: "گرافیک", value: "Intel Iris Xe" },
      { label: "حافظه رم", value: "۱۶ گیگابایت" }, { label: "حافظه داخلی", value: "۵۱۲ گیگابایت SSD" }, { label: "صفحه نمایش", value: "۱۵٫۶ اینچ" }],
    warranty: "۱۸ ماه گارانتی فروشگاه", images: ["/images/hero/laptop-2026.png"],
  };
  const request = { productId: product.id, productVersion: product.version, idempotencyKey: randomUUID(),
    notes: "مخاطب دانشجویان هستند. این محصول یک نمونه ساختگی برای ارزیابی نگارش است؛ نام مدل یا مشخصات دیگری به آن اضافه نکن.", sources: [] };
  const started = Date.now();
  const result = await generateArticle(product, request, []);
  const validated = validateGeneratedArticle(result.article, product, request, []);
  const path = "/tmp/lamerd-blog-ai-check.json";
  await writeFile(path, JSON.stringify({ model: generationConfig().model, usage: result.usage, ...validated }, null, 2), { mode: 0o600 });
  console.log(JSON.stringify({ valid: true, model: generationConfig().model, elapsedMs: Date.now() - started, words: plainText(validated.post.body).split(/\s+/).length, usage: result.usage, report: path }));
}
main().catch((error) => {
  console.error(error instanceof GenerationFailure ? `GapGPT acceptance check failed: ${error.code}. No automatic retry was made.` : error instanceof Error ? error.message : "Acceptance check failed.");
  process.exitCode = 1;
});
