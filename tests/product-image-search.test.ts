import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import dns from "node:dns/promises";
import https from "node:https";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import sharp from "sharp";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "../src/lib/s3";
import { POST as importProductImage } from "../src/app/api/admin/product-images/import/route";
import { productImageSourceUrl } from "../src/lib/product-image-url";
import { fetchProductImageSource, isPublicImageAddress } from "../src/lib/product-image-fetch";
import { productPageImages } from "../src/lib/product-image-metadata";
import { findProductImages, productImageSearchSources } from "../src/lib/product-image-search";
import { catalogPhoto } from "./fixtures/catalog-photo";

const pageUrl = "https://www.lenovo.com/product/t14";
const photo = "https://p1-ofp.static.pub/t14.jpg";
const searchResult = {
  status: "completed", output: [
    { type: "web_search_call", status: "completed" },
    { type: "message", content: [{ type: "output_text", text: "Invented https://bad.com/image.jpg", annotations: [
      { type: "url_citation", url: pageUrl, title: "ThinkPad T14" },
      { type: "url_citation", url: pageUrl },
      { type: "url_citation", url: "http://127.0.0.1/" },
    ] }] },
  ],
};

function remoteMock(t: TestContext, respond: (url: URL) => { body?: string | Buffer; status?: number; headers?: Record<string, string> }) {
  t.mock.method(dns, "lookup", async () => [{ address: "93.184.216.34", family: 4 }]);
  t.mock.method(https, "get", (url: URL, options: https.RequestOptions, callback: (response: Readable) => void) => {
    assert.equal(options.agent, false);
    assert.equal(options.family, 4);
    assert.ok(options.signal);
    const lookup = options.lookup as (host: string, options: object, callback: (error: Error | null, address: string, family: number) => void) => void;
    lookup(url.hostname, {}, (error, address, family) => { assert.equal(error, null); assert.equal(address, "93.184.216.34"); assert.equal(family, 4); });
    const result = respond(url);
    const response = Object.assign(Readable.from([Buffer.from(result.body ?? "")]), {
      statusCode: result.status ?? 200, headers: { "content-type": "text/html", ...result.headers },
    });
    queueMicrotask(() => callback(response));
    return new EventEmitter();
  });
}

test("remote URL and address policy excludes private networks, metadata, credentials and alternate protocols", () => {
  for (const url of ["http://lenovo.com/a", "file:///etc/passwd", "data:image/png,a", "https://127.0.0.1/", "https://0x7f000001/",
    "https://[::1]/", "https://localhost/", "https://host.internal/", "https://host.local/", "https://user:pass@lenovo.com/a", "https://lenovo.com:444/a", "https://lenovo.com./a"])
    assert.equal(productImageSourceUrl(url), null, url);
  assert.equal(productImageSourceUrl("/a.jpg#fragment", pageUrl), "https://www.lenovo.com/a.jpg");
  for (const ip of ["0.0.0.0", "127.0.0.2", "10.2.3.4", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "224.1.1.1", "192.0.2.3",
    "::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "fe80::1", "fc00::1", "2001:db8::1", "2002:7f00:1::", "invalid"])
    assert.equal(isPublicImageAddress(ip), false, ip);
  assert.equal(isPublicImageAddress("8.8.8.8"), true);
  assert.equal(isPublicImageAddress("2606:4700:4700::1111"), true);
});

test("product page metadata supports structured galleries, relative URLs, entities and duplicate removal", () => {
  const html = `<script type="application/ld+json">{"@graph":[{"@type":"Organization","image":"/logo.png"},{"@type":["Thing","Product"],"image":["/front.jpg",{"contentUrl":"//cdn.lenovo.com/side.png"}]}]}</script>
    <meta content="/front.jpg" property="og:image"><meta name='twitter:image' content='/back.jpg?a=1&amp;b=2'>
    <meta property="og:image" content="https://127.0.0.1/private.jpg"><meta property="og:image" content="/vector.svg">
    <script type="application/ld+json">broken</script><img src="/banner.jpg">`;
  assert.deepEqual(productPageImages(html, pageUrl), ["https://www.lenovo.com/front.jpg", "https://cdn.lenovo.com/side.png", "https://www.lenovo.com/back.jpg?a=1&b=2"]);
  assert.deepEqual(productPageImages("<meta name='twitter:image' content='&#x2f;photo.jpg'>", pageUrl), ["https://www.lenovo.com/photo.jpg"]);
});

test("image sources must come from completed web search citations rather than model text", () => {
  assert.deepEqual(productImageSearchSources(searchResult), [{ url: pageUrl, title: "ThinkPad T14" }]);
  assert.throws(() => productImageSearchSources({ ...searchResult, status: "incomplete" }), /invalid_output/);
  assert.throws(() => productImageSearchSources({ ...searchResult, output: searchResult.output.slice(1) }), /invalid_output/);
});

test("safe fetch pins DNS, follows checked HTTPS redirects, and bounds pages and image formats", async (t) => {
  remoteMock(t, (url) => url.pathname === "/redirect" ? { status: 302, headers: { location: pageUrl } }
    : url.pathname === "/private" ? { status: 302, headers: { location: "https://127.0.0.1/secret" } }
    : url.pathname === "/oversize" ? { body: Buffer.alloc(1024 * 1024 + 1) }
    : url.pathname === "/oversize-product" ? { body: Buffer.alloc(4 * 1024 * 1024 + 1) }
    : { body: "<html>product</html>" });
  assert.equal((await fetchProductImageSource("https://www.lenovo.com/redirect", "page")).url, pageUrl);
  await assert.rejects(fetchProductImageSource("https://www.lenovo.com/private", "page"), /unsafe_url/);
  assert.equal((await fetchProductImageSource("https://www.lenovo.com/oversize", "page")).body.length, 1024 * 1024);
  await assert.rejects(fetchProductImageSource("https://www.lenovo.com/oversize-product", "page", 10000, true), /remote_too_large/);
  await assert.rejects(fetchProductImageSource(pageUrl, "image"), /invalid_remote_response/);
  t.mock.method(dns, "lookup", async () => [{ address: "127.0.0.1", family: 4 }]);
  await assert.rejects(fetchProductImageSource(pageUrl, "page"), /unsafe_address/);
});

test("image search uses the existing account, handles failures, and never uses ungrounded photo URLs", async (t) => {
  const keys = ["GAPGPT_API_KEY", "GAPGPT_BASE_URL", "PRODUCT_AI_IMAGE_MODEL"];
  const old = keys.map((key) => process.env[key]);
  t.after(() => keys.forEach((key, i) => { if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i]; }));
  Object.assign(process.env, { GAPGPT_API_KEY: "test-only", GAPGPT_BASE_URL: "https://api.gapgpt.app/v1", PRODUCT_AI_IMAGE_MODEL: "gpt-4.1-mini" });
  let providerStatus = 200;
  let providerResult: unknown = searchResult;
  let pageFails = false;
  const cleanPhoto = await catalogPhoto();
  const busyPhoto = await catalogPhoto({ background: "desk" });
  let candidateBytes = cleanPhoto;
  let pageHtml = `<meta property="og:image" content="${photo}">`;
  const extraPhotos = new Map<string, Buffer>();
  remoteMock(t, (url) => url.href === photo ? { body: candidateBytes, headers: { "content-type": "image/png" } }
    : extraPhotos.has(url.href) ? { body: extraPhotos.get(url.href), headers: { "content-type": "image/png" } }
    : pageFails ? { status: 403 } : { body: pageHtml });
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.gapgpt.app/v1/responses");
    assert.equal(new Headers(init.headers).get("Authorization"), "Bearer test-only");
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, "gpt-4.1-mini");
    assert.deepEqual(body.tools, [{ type: "web_search_preview" }]);
    assert.equal(body.tool_choice, "required");
    assert.equal(body.store, false);
    assert.equal(body.max_tool_calls, 2);
    assert.match(body.instructions, /white background/);
    assert.equal(init.redirect, "error");
    return Response.json(providerResult, { status: providerStatus });
  });
  assert.deepEqual(await findProductImages("ThinkPad T14"), { images: [{ url: photo, sourceUrl: pageUrl, title: "ThinkPad T14" }], warnings: [] });
  candidateBytes = busyPhoto;
  const fallback = await findProductImages("ThinkPad T14");
  assert.deepEqual(fallback.images.map(({ url }) => url), [photo]);
  assert.match(fallback.warnings[0], /زمینه‌های دیگر/);
  candidateBytes = cleanPhoto;
  const largePhoto = "https://p1-ofp.static.pub/t14-large.jpg";
  extraPhotos.set(largePhoto, await catalogPhoto({ width: 1600, height: 1200 }));
  for (let i = 0; i < 3; i++) extraPhotos.set(`https://p1-ofp.static.pub/desk-${i}.jpg`, busyPhoto);
  pageHtml = `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", image: [
    ...Array.from({ length: 3 }, (_, i) => `https://p1-ofp.static.pub/desk-${i}.jpg`), photo, largePhoto, photo,
  ] })}</script>`;
  const ranked = await findProductImages("ThinkPad T14");
  assert.deepEqual(ranked.images.map(({ url }) => url), [largePhoto, photo]);
  pageFails = true;
  const empty = await findProductImages("ThinkPad T14");
  assert.deepEqual(empty.images, []);
  assert.equal(empty.warnings.length, 1);
  // A blocked catalog site must not hide accessible photos from a cited review page.
  const reviewUrl = "https://laptopmedia.com/review/thinkpad-t14-gen-5/";
  providerResult = { status: "completed", output: [searchResult.output[0], { type: "message", content: [{ annotations: [
    { type: "url_citation", url: reviewUrl, title: "ThinkPad T14 Gen 5 Review" },
    { type: "url_citation", url: pageUrl, title: "ThinkPad T14" },
  ] }] }] };
  assert.deepEqual(productImageSearchSources(providerResult).map(({ url }) => url), [pageUrl, reviewUrl]);
  remoteMock(t, (url) => url.href === pageUrl ? { status: 403 } : url.href === reviewUrl
    ? { body: `<meta property="og:image" content="${photo}">` }
    : { body: busyPhoto, headers: { "content-type": "image/png" } });
  const reviewFallback = await findProductImages("ThinkPad T14");
  assert.deepEqual(reviewFallback.images, [{ url: photo, sourceUrl: reviewUrl, title: "ThinkPad T14 Gen 5 Review" }]);
  assert.match(reviewFallback.warnings[0], /زمینه‌های دیگر/);
  providerResult = { ...searchResult, output: [] };
  await assert.rejects(findProductImages("ThinkPad T14"), /invalid_output/);
  providerStatus = 429;
  await assert.rejects(findProductImages("ThinkPad T14"), /provider/);
});

test("image import validates bytes, optimizes to WebP, stores a durable URL and rejects unsafe requests", async (t) => {
  const env = { NODE_ENV: "development", ADMIN_PASSWORD: "", MONGODB_URI: "", LIARA_ENDPOINT: "https://storage.iran.liara.space",
    LIARA_BUCKET_NAME: "test-products", LIARA_ACCESS_KEY: "test", LIARA_SECRET_KEY: "test", LIARA_PUBLIC_BASE_URL: "https://images.lapiran.com" };
  const previous = Object.keys(env).map((key) => process.env[key]);
  t.after(() => Object.keys(env).forEach((key, i) => { if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i]; }));
  Object.assign(process.env, env);
  let bytes = await catalogPhoto({ background: "transparent" });
  remoteMock(t, () => ({ body: bytes, headers: { "content-type": "image/png" } }));
  let writes = 0;
  t.mock.method(s3, "send", async (command: PutObjectCommand) => {
    assert.ok(command instanceof PutObjectCommand);
    assert.equal(command.input.Bucket, "test-products");
    assert.equal(command.input.ContentType, "image/webp");
    assert.match(command.input.Key!, /^products\/.+\.webp$/);
    assert.equal((await sharp(command.input.Body as Buffer).metadata()).format, "webp");
    assert.equal((await sharp(command.input.Body as Buffer).metadata()).hasAlpha, false);
    if (writes === 1) {
      const decoded = await sharp(command.input.Body as Buffer).raw().toBuffer();
      assert.ok(decoded[0] < 200 && decoded[2] < 100, "fallback keeps its colored background");
    }
    writes++;
    return {};
  });
  function request(url = photo, headers: Record<string, string> = {}) {
    return new Request("https://lapiran.com/api/admin/product-images/import", {
      method: "POST", headers: { "content-type": "application/json", origin: "https://lapiran.com", ...headers }, body: JSON.stringify({ url }),
    });
  }
  const response = await importProductImage(request());
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.match(result.image.url, /^https:\/\/images\.lapiran\.com\/products\/.+\.webp$/);
  assert.equal(result.image.optimization.width, 800);
  assert.equal(writes, 1);
  bytes = await catalogPhoto({ background: "busy" });
  assert.equal((await importProductImage(request())).status, 201);
  assert.equal(writes, 2);
  bytes = await catalogPhoto({ width: 300, height: 200 });
  const unsuitable = await importProductImage(request());
  assert.equal(unsuitable.status, 422);
  assert.match((await unsuitable.json()).error, /کیفیت کافی/);
  bytes = Buffer.from("forged image");
  assert.equal((await importProductImage(request())).status, 422);
  assert.equal((await importProductImage(request("https://127.0.0.1/photo.png"))).status, 400);
  assert.equal((await importProductImage(request(photo, { origin: "https://evil.com" }))).status, 403);
  assert.equal((await importProductImage(request(photo, { "content-type": "text/plain" }))).status, 415);
  Object.assign(process.env, { NODE_ENV: "production" });
  assert.equal((await importProductImage(request())).status, 401);
  assert.equal(writes, 2);
});
