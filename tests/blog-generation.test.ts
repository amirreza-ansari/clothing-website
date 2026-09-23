import test from "node:test";
import assert from "node:assert/strict";
import { parseGenerationRequest, validateGeneratedArticle, generationSlug } from "../src/lib/blog/generation-contract";
import { generateArticle, generationConfig, ARTICLE_OUTPUT_TOKENS, ARTICLE_LEASE_MS, ARTICLE_TIMEOUT_MS } from "../src/lib/blog/generation-provider";
import { assembleGeneratedArticle } from "../src/lib/blog/generation-content";
import { generationProduct as product, generationRequest as request, articleFixture, compactArticleFixture } from "./fixtures/blog-generation";

test("generation input accepts bounded source excerpts and rejects unsafe or empty references", () => {
  assert.deepEqual(parseGenerationRequest(request), request);
  for (const url of ["javascript:alert(1)", "http://example.com", "/product/test", "https://user:pass@example.com"]) {
    assert.throws(() => parseGenerationRequest({ ...request, sources: [{ ...request.sources[0], url }] }));
  }
  assert.throws(() => parseGenerationRequest({ ...request, sources: [{ ...request.sources[0], excerpt: "" }] }));
  assert.throws(() => parseGenerationRequest({ ...request, sources: Array(6).fill(request.sources[0]) }));
  assert.throws(() => parseGenerationRequest({ ...request, notes: "x".repeat(3001) }));
  assert.throws(() => parseGenerationRequest({ ...request, productId: "bad" }));
  assert.throws(() => parseGenerationRequest({ ...request, idempotencyKey: "bad" }));
});

test("generated article keeps rich content, complete SEO and forced private status", () => {
  const raw = { ...articleFixture(), status: "published", author: "Made up reviewer", publishAt: "2026-09-19T12:00" };
  const { post } = validateGeneratedArticle(raw, product, request, []);
  assert.equal(post.status, "draft");
  assert.equal(post.publishAt, null);
  assert.equal(post.author, "تحریریه لپ ایران");
  assert.equal(post.cover, product.images[0]);
  assert.ok(post.seoTitle && post.seoDescription && post.summary);
  assert.match(post.searchText, /منابع/);
  assert.equal(post.body.content?.filter((n) => n.type === "productCard").length, 1);
  assert.ok(generationSlug(post.slug, product.id).length <= 120);
});

test("invalid structure, invented references, missing rich content and incomplete SEO are rejected", () => {
  for (const patch of [
    { seoTitle: "" }, { categoryId: "invented" }, { summary: "" }, { evidence: [{ source: 0, quote: "ساختگی" }] },
    { body: { type: "doc", content: [{ type: "script", text: "alert(1)" }] } },
  ]) assert.throws(() => validateGeneratedArticle({ ...articleFixture(), ...patch }, product, request, []));
  for (const node of [
    { type: "image", attrs: { src: "https://example.com/invented.jpg", alt: "تصویر", title: "تصویر" } },
    { type: "productCard", attrs: { productId: "64b000000000000000000002" } },
    { type: "paragraph", content: [{ type: "text", text: "لینک", marks: [{ type: "link", attrs: { href: "https://other.example.com" } }] }] },
  ]) {
    const raw = articleFixture();
    const body = { ...raw.body, content: [...raw.body.content, node] };
    assert.throws(() => validateGeneratedArticle({ ...raw, body }, product, request, []));
  }
  const good = { ...articleFixture(), evidence: [{ source: 0, quote: "حافظه رم ۱۶ گیگابایتی" }] };
  assert.ok(validateGeneratedArticle(good, product, request, []).post);
});

test("products without photos remain valid without invented artwork", () => {
  const raw = articleFixture();
  raw.body.content = raw.body.content.filter((node) => node.type !== "image");
  const { post } = validateGeneratedArticle(raw, { ...product, images: [] }, { ...request, sources: [] }, []);
  assert.equal(post.cover, "");
  assert.equal(post.coverAlt, "");
  assert.equal(post.body.content?.some((node) => node.type === "image"), false);
});

test("provider is independent of storefront chat, bounded, and rejects truncated/non-JSON output", async (t) => {
  const old = { enabled: process.env.BLOG_AI_ENABLED, key: process.env.GAPGPT_API_KEY, model: process.env.BLOG_AI_MODEL, base: process.env.GAPGPT_BASE_URL };
  Object.assign(process.env, { BLOG_AI_ENABLED: "true", GAPGPT_API_KEY: "test-secret", BLOG_AI_MODEL: "gpt-5.6-sol", GAPGPT_BASE_URL: "https://api.gapgpt.app/v1" });
  t.after(() => {
    for (const [key, value] of Object.entries({ BLOG_AI_ENABLED: old.enabled, GAPGPT_API_KEY: old.key, BLOG_AI_MODEL: old.model, GAPGPT_BASE_URL: old.base })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  assert.equal(generationConfig().model, "gpt-5.6-sol");
  let response: unknown = { choices: [{ finish_reason: "stop", message: { content: JSON.stringify(compactArticleFixture()) } }], usage: { prompt_tokens: 100, completion_tokens: 200 } };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.gapgpt.app/v1/chat/completions");
    const payload = JSON.parse(String(init.body));
    assert.equal(payload.max_completion_tokens, ARTICLE_OUTPUT_TOKENS);
    assert.equal(payload.stream, true);
    assert.equal(payload.stream_options.include_usage, true);
    assert.equal(payload.model, "gpt-5.6-sol");
    assert.ok(payload.messages[0].content.includes("No browsing took place"));
    return Response.json(response);
  });
  assert.deepEqual((await generateArticle(product, request, [])).usage, { input: 100, output: 200 });
  response = { choices: [{ finish_reason: "length", message: { content: "{}" } }] };
  await assert.rejects(generateArticle(product, request, []), /invalid_output/);
  response = { choices: [{ finish_reason: "stop", message: { content: "not JSON" } }] };
  await assert.rejects(generateArticle(product, request, []), /invalid_output/);
});

test("compact prose becomes valid rich content with exact catalog specs and an encoded internal link", () => {
  const snapshot = { ...product, slug: "لپ تاپ-ایسوس", images: [...product.images, ...product.images] };
  const assembled = assembleGeneratedArticle(compactArticleFixture(), snapshot);
  const { post } = validateGeneratedArticle(assembled, snapshot, request, []);
  const nodes = post.body.content!;
  assert.equal(nodes.filter((node) => node.type === "image").length, 1);
  assert.equal(nodes.filter((node) => node.type === "productCard").length, 1);
  const table = nodes.find((node) => node.type === "table")!;
  assert.deepEqual(table.content!.slice(1).map((row) => row.content!.map((cell) => cell.content![0].content![0].text)), product.specs.map((s) => [s.label, s.value]));
  assert.ok(JSON.stringify(post.body).includes(`/product/${encodeURIComponent(snapshot.slug)}`));
  assert.ok(JSON.stringify(post.body).includes(`${product.name} در لپ ایران`));
  for (const patch of [{ sections: [] }, { faqs: [] }, { introduction: [] }, { conclusion: "" }])
    assert.throws(() => assembleGeneratedArticle({ ...compactArticleFixture(), ...patch }, product));
  const noImages = assembleGeneratedArticle(compactArticleFixture(), { ...product, images: [], specs: [] });
  assert.ok(validateGeneratedArticle(noImages, { ...product, images: [], specs: [] }, request, []).post);
  const compact = compactArticleFixture();
  const singleParagraphs = assembleGeneratedArticle({ ...compact, introduction: compact.introduction[0],
    sections: compact.sections.map((section) => ({ ...section, paragraphs: section.paragraphs[0] })),
  }, product);
  assert.deepEqual(singleParagraphs.body, assembleGeneratedArticle(compact, product).body);
  assert.ok(ARTICLE_TIMEOUT_MS > 180_000);
  assert.ok(ARTICLE_LEASE_MS > ARTICLE_TIMEOUT_MS);
  assert.ok(ARTICLE_LEASE_MS < 600_000);
});
