import test from "node:test";
import assert from "node:assert/strict";
import { explicitTomanPrice, parseProductAiRequest, validateProductAiResult, normalizeProductAiSlug, type ProductAiCatalog } from "../src/lib/product-ai-contract";
import { generateProductFields } from "../src/lib/product-ai";

const catalog: ProductAiCatalog = {
  categories: [{ value: "laptop", label: "لپ‌تاپ", depth: 0 }, { value: "keyboard", label: "کیبورد", depth: 0 }],
  brandCategories: [{ id: "laptop", name: "لپ‌تاپ", parentId: null }, { id: "keyboard", name: "کیبورد", parentId: null }],
  brands: [{ id: "asus", name: "ASUS", label: "ایسوس", active: true, categoryIds: ["laptop"], image: "", order: 0, showOnHome: true }],
};
const output = { fields: { name: "لپ‌تاپ ایسوس", slug: "asus-vivobook-16gb", categoryId: "laptop", brand: "ASUS", ram: 16, fixedPrice: 42000000, stock: 3, warranty: "۱۸ ماه سازگار", attributes: [{ label: "نوع حافظه", value: "SSD" }] }, warnings: ["مدل دقیق پردازنده را وارد کنید."] };

test("explicit Persian prices preserve Toman amounts and convert only rial amounts", () => {
  for (const text of ["قیمت ۴۲ میلیون تومان", "قیمت ۴۲٬۰۰۰٬۰۰۰ تومان", "۴۲۰۰۰۰۰۰۰ ریال", "42 million tomans", "٤٢ میلیون تومان", "۴۲۰ میلیون ریال"])
    assert.equal(explicitTomanPrice(text), 42000000);
  assert.equal(explicitTomanPrice("قیمت ۱٫۵ میلیون تومان"), 1500000);
  assert.equal(explicitTomanPrice("۱۲۰۰ دلار"), null);
  assert.equal(explicitTomanPrice("قیمت ۴۲ میلیون"), null);
  assert.equal(explicitTomanPrice("قیمت ۴۲ میلیون تومان، تخفیف ۲ میلیون تومان"), null);
  assert.equal(explicitTomanPrice("۴۲ میلیون و ۵۰۰ هزار تومان"), null);
  assert.equal(explicitTomanPrice("-1000 تومان"), null);
});

test("AI requests are bounded and cannot accept arbitrary modes or product identifiers", () => {
  assert.deepEqual(parseProductAiRequest({ mode: "autofill", description: " لپ‌تاپ ایسوس " }), { mode: "autofill", description: "لپ‌تاپ ایسوس" });
  for (const patch of [{ mode: "save" }, { mode: ["slug"] }, { description: "" }, { description: "x".repeat(6001) }, { productId: { $ne: null } }])
    assert.throws(() => parseProductAiRequest({ mode: "slug", description: "ایسوس", ...patch }));
});

test("autofill validates editable fields and omits unknown values and protected media", () => {
  const result = validateProductAiResult({ ...output, fields: { ...output.fields, rating: null, gpu: null, discountPercent: 0, images: ["invented"], colors: ["#000000"], _id: "other", reservedStock: 5 } }, "autofill", catalog);
  assert.equal(result.fields.ram, "16");
  assert.equal(result.fields.fixedPrice, "42000000");
  assert.equal(result.fields.discountPercent, "0");
  for (const field of ["rating", "gpu", "images", "colors", "_id", "reservedStock"]) assert.equal(field in result.fields, false);
  assert.deepEqual(result.fields.attributes, output.fields.attributes);
  assert.deepEqual(result.warnings, output.warnings);
});

test("unknown, archived and mismatched brands/categories require manual selection", () => {
  let result = validateProductAiResult({ fields: { ...output.fields, categoryId: "invented", brand: "invented" } }, "autofill", catalog);
  assert.equal(result.fields.categoryId, undefined);
  assert.equal(result.fields.brand, undefined);
  assert.equal(result.warnings.length, 2);
  result = validateProductAiResult({ fields: { ...output.fields, categoryId: "keyboard" } }, "autofill", catalog);
  assert.equal(result.fields.brand, undefined);
  result = validateProductAiResult(output, "autofill", { ...catalog, brands: catalog.brands.map((b) => ({ ...b, active: false })) });
  assert.equal(result.fields.brand, undefined);
});

test("malformed numeric/spec data and incomplete dynamic pricing never reach the form", () => {
  for (const patch of [{ stock: -1 }, { stock: 1.5 }, { fixedPrice: true }, { fixedPrice: "۴۲ میلیون" },
    { rating: 6 }, { discountPercent: 101 }, { ram: Infinity }, { pricingMode: "dynamic" }, { currency: "EUR" },
    { attributes: Array(101).fill({ label: "a", value: "b" }) }, { attributes: [{ label: "", value: "b" }] }, { badges: ["invented"] }]) {
    assert.throws(() => validateProductAiResult({ fields: { ...output.fields, ...patch } }, "autofill", catalog));
  }
  assert.throws(() => validateProductAiResult({ fields: { images: [] } }, "autofill", catalog));
  assert.equal(validateProductAiResult({ fields: { pricingMode: "dynamic", currency: "AED", foreignPrice: 1500.5 } }, "autofill", catalog).fields.foreignPrice, "1500.5");
});

test("slug mode only changes a valid English slug, including from a Persian product description", () => {
  assert.deepEqual(validateProductAiResult(output, "slug", catalog), { fields: { slug: output.fields.slug }, warnings: [] });
  assert.equal(normalizeProductAiSlug(" ASUS_Vivobook 15 "), "asus-vivobook-15");
  for (const value of ["", "../../admin", "https://example.com", "محصول", "<script>", "-bad", "bad?slug"])
    assert.throws(() => normalizeProductAiSlug(value));
  assert.throws(() => validateProductAiResult({ fields: { name: "test" } }, "slug", catalog));
});

test("GapGPT uses server credentials and an independently configurable autofill model", async (t) => {
  const keys = ["GAPGPT_API_KEY", "GAPGPT_BASE_URL", "GAPGPT_MODEL", "PRODUCT_AI_MODEL", "CHAT_ENABLED", "BLOG_AI_ENABLED"];
  const old = keys.map((key) => process.env[key]);
  t.after(() => keys.forEach((key, i) => { if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i]; }));
  Object.assign(process.env, { GAPGPT_API_KEY: "test-only", GAPGPT_BASE_URL: "https://api.gapgpt.app/v1/", GAPGPT_MODEL: "another-model", CHAT_ENABLED: "false", BLOG_AI_ENABLED: "false" });
  delete process.env.PRODUCT_AI_MODEL;
  let expectedModel = "gpt-4o-mini";
  let response: unknown = { choices: [{ finish_reason: "stop", message: { content: JSON.stringify(output) } }] };
  let status = 200;
  const request = { mode: "autofill" as const, description: "لپ‌تاپ ایسوس، رم ۱۶ گیگ، قیمت ۴۲ میلیون تومان" };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.gapgpt.app/v1/chat/completions");
    assert.equal(new Headers(init.headers).get("Authorization"), "Bearer test-only");
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, expectedModel);
    assert.equal(body.response_format.type, "json_schema");
    assert.equal(body.response_format.json_schema.strict, true);
    assert.deepEqual(body.response_format.json_schema.schema.properties.fields.properties.currency.enum, ["USD", "AED", null]);
    assert.equal(body.stream, false);
    assert.equal(init.redirect, "error");
    assert.ok(init.signal);
    assert.match(body.messages[0].content, /do not invent/);
    assert.equal(JSON.parse(body.messages[1].content).description, request.description);
    return Response.json(response, { status });
  });
  assert.equal((await generateProductFields(request, catalog)).fields.stock, "3");
  process.env.PRODUCT_AI_MODEL = expectedModel = "gpt-4.1-mini";
  assert.equal((await generateProductFields(request, catalog)).fields.stock, "3");
  response = { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ ...output, fields: { ...output.fields, fixedPrice: 4200000 } }) } }] };
  assert.equal((await generateProductFields(request, catalog)).fields.fixedPrice, "42000000");
  response = { choices: [{ finish_reason: "length", message: { content: JSON.stringify(output) } }] };
  await assert.rejects(generateProductFields(request, catalog), /invalid_output/);
  response = { choices: [{ finish_reason: "stop", message: { content: "not JSON" } }] };
  await assert.rejects(generateProductFields(request, catalog), /invalid_output/);
  response = { choices: [{ finish_reason: "stop", message: { refusal: "no" } }] };
  await assert.rejects(generateProductFields(request, catalog), /invalid_output/);
  status = 429;
  await assert.rejects(generateProductFields(request, catalog), /provider/);
  process.env.GAPGPT_BASE_URL = "https://untrusted.invalid/v1";
  await assert.rejects(generateProductFields(request, catalog), /configuration/);
  process.env.GAPGPT_BASE_URL = "https://api.gapgpt.app/v1";
  delete process.env.GAPGPT_API_KEY;
  await assert.rejects(generateProductFields(request, catalog), /configuration/);
});
