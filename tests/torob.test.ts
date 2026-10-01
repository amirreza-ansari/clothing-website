import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPair, SignJWT } from "jose";
import { Types } from "mongoose";
import { authenticateTorob } from "../src/lib/torob/auth";
import { encodeTorobCursor, parseTorobRequest, torobProductSlug } from "../src/lib/torob/contract";
import { serializeTorobProduct } from "../src/lib/torob/products";
import { createTorobHandler } from "../src/lib/torob/handler";
import { POST } from "../src/app/api/torob/v3/products/route";

const origin = "https://lapiran.com";
const id = "507f1f77bcf86cd799439011";

test("Torob accepts only explicit, mutually exclusive request modes", () => {
  assert.deepEqual(parseTorobRequest({ page: 1, sort: "date_added_desc" }), { kind: "page", page: 1, sort: "date_added_desc" });
  assert.equal(parseTorobRequest({ page: 2, sort: "date_updated_desc" }).kind, "page");
  assert.deepEqual(parseTorobRequest({ page_uniques: [id, id, "deleted-id"] }), { kind: "ids", ids: [id, "deleted-id"] });
  assert.equal(parseTorobRequest({ page_urls: [`${origin}/product/سرفیس`] }).kind, "urls");
  assert.deepEqual(parseTorobRequest({ sort: "product_id_desc" }), { kind: "cursor", page: 1 });
  assert.deepEqual(parseTorobRequest({ sort: "product_id_desc", cursor: encodeTorobCursor(id, 2) }), { kind: "cursor", page: 2, after: id });
  for (const body of [null, [], 1, "", {}, { page: 1 }, { sort: "date_added_desc" },
    { page: "1", sort: "date_added_desc" }, { page: 0, sort: "date_added_desc" }, { page: 1.5, sort: "date_added_desc" },
    { page: Number.MAX_SAFE_INTEGER, sort: "date_added_desc" }, { page: 1, sort: "invalid" },
    { page: 1, sort: "product_id_desc" }, { sort: "product_id_desc", size: 100 }, { sort: "product_id_desc", limit: 100 },
    { sort: "product_id_desc", cursor: null }, { sort: "product_id_desc", cursor: "garbage" },
    { sort: "product_id_desc", cursor: encodeTorobCursor("not-an-id", 2) },
    { sort: "product_id_desc", cursor: encodeTorobCursor(id, 1) },
    { page_uniques: [] }, { page_urls: [] }, { page_uniques: [null] }, { page_uniques: [" "] },
    { page_uniques: ["x".repeat(201)] }, { page_urls: ["/product/test"] },
    { page_urls: ["javascript:alert(1)"] }, { page_urls: ["https://user:pass@lapiran.com/product/test"] },
    { page_urls: [`${origin}/product/bad%`] }, { page_uniques: [id], page_urls: [`${origin}/product/test`] },
    { page_uniques: [id], sort: "date_added_desc" }]) {
    assert.throws(() => parseTorobRequest(body), { status: 400 }, JSON.stringify(body));
  }
});

test("Torob URL matching handles Persian slugs, aliases and tracking without accepting foreign hosts", () => {
  const slug = "سرفیس+۹%";
  for (const prefix of [origin, "https://www.lapiran.com", "http://lapiran.com"]) {
    assert.equal(torobProductSlug(`${prefix}/product/${encodeURIComponent(slug)}/?utm_source=torob#details`, origin), slug);
  }
  assert.equal(torobProductSlug(`${origin}/product/discount%2520`, origin), "discount%20");
  for (const url of ["https://evil.com/product/test", "https://lapiran.com.evil.com/product/test", `${origin}/products/test`, `${origin}/product/test/extra`]) {
    assert.equal(torobProductSlug(url, origin), null);
  }
});

test("Torob serialization preserves storefront pricing, inventory, original images and specs", () => {
  const added = new Date("2024-01-01T00:00:00Z");
  const updated = new Date("2024-01-03T00:00:00Z");
  const source = { _id: new Types.ObjectId(id), name: "محصول", slug: "سرفیس+۹", price: 98743500,
    discountPercent: 7, pricing: { roundingZeros: 2 }, stock: 2, reservedStock: 2,
    images: ["/images/main.png", "https://storage.example.com/original.jpg"],
    specs: { attributes: [{ label: "اتصال", value: "USB" }] }, warranty: "گارانتی اصالت",
    description: "<p>توضیح &amp; معرفی</p><script>private()</script>",
    createdAt: added, updatedAt: added, torobCategory: { name: "لپ‌تاپ", updatedAt: updated } };
  const product = serializeTorobProduct(source, origin);
  assert.equal(product.page_unique, id);
  assert.equal(product.page_url, `${origin}/product/${encodeURIComponent(source.slug)}`);
  assert.equal(product.current_price, 91831500);
  assert.equal(product.old_price, source.price);
  assert.equal(product.availability, false);
  assert.deepEqual(product.image_links, [`${origin}/images/main.png`, source.images[1]]);
  assert.deepEqual(product.spec, { اتصال: "USB" });
  assert.equal(product.category_name, "لپ‌تاپ");
  assert.equal(product.guarantee, source.warranty);
  assert.equal(product.short_desc, "توضیح & معرفی");
  assert.equal(product.date_added, added.toISOString());
  assert.equal(product.date_updated, updated.toISOString());
  const plain = serializeTorobProduct({ ...source, stock: 3, discountPercent: 0, specs: undefined, images: [], description: "", torobCategory: undefined }, origin);
  assert.equal(plain.availability, true);
  assert.equal(plain.old_price, undefined);
  assert.deepEqual(plain.spec, {});
  assert.equal(plain.date_updated, plain.date_added);
  assert.equal(serializeTorobProduct({ ...source, price: 0, stock: 0 }, origin).current_price, 0);
  assert.equal(serializeTorobProduct({ ...source, name: "🙂".repeat(501), warranty: "x".repeat(201) }, origin).guarantee?.length, 200);
  for (const price of [NaN, Infinity, -1, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => serializeTorobProduct({ ...source, price }, origin));
  }
  for (const image of ["", "javascript:alert(1)", `https://example.com/${"a".repeat(1000)}`]) {
    assert.throws(() => serializeTorobProduct({ ...source, images: [image] }, origin));
  }
});

test("Torob JWT requires the correct signature, algorithm, audience, time window and version", async () => {
  const pair = await generateKeyPair("EdDSA");
  const now = Math.floor(Date.now() / 1000);
  const sign = (claims: Record<string, unknown> = {}, header: Record<string, unknown> = {}) =>
    new SignJWT({ aud: "lapiran.com", exp: now + 300, nbf: now - 10, ...claims })
      .setProtectedHeader({ alg: "EdDSA", typ: "JWT", v: 1, ...header }).sign(pair.privateKey);
  const request = (token: string, headers: Record<string, string> = { "X-Torob-Token-Version": "1" }) =>
    new Request(`${origin}/api/torob/v3/products`, { headers: { "X-Torob-Token": token, ...headers } });
  const good = await sign();
  await authenticateTorob(request(good), origin, Promise.resolve(pair.publicKey));
  await authenticateTorob(request(good, { "C-Torob-Token-Version": "1" }), origin, Promise.resolve(pair.publicKey));
  const invalidTokens = ["malformed", `${good.slice(0, -10)}AAAAAAAAAA`, await sign({ exp: now - 1 }),
    await sign({ exp: now }), await sign({ nbf: now + 60 }), await sign({ aud: "another-shop.com" }),
    await sign({ aud: ["lapiran.com", "evil.com"] }), await sign({ exp: undefined }), await sign({ nbf: undefined }),
    await sign({ aud: undefined }), await sign({}, { v: 2 }),
    await new SignJWT({ aud: "lapiran.com", exp: now + 300, nbf: now - 10 }).setProtectedHeader({ alg: "HS256" }).sign(new Uint8Array(32))];
  for (const token of invalidTokens) await assert.rejects(authenticateTorob(request(token), origin, Promise.resolve(pair.publicKey)), { status: 401 });
  const invalidVersions: Record<string, string>[] = [{}, { "X-Torob-Token-Version": "2" }, { "X-Torob-Token-Version": "1", "C-Torob-Token-Version": "2" }];
  for (const headers of invalidVersions) {
    await assert.rejects(authenticateTorob(request(good, headers), origin, Promise.resolve(pair.publicKey)), { status: 401 });
  }
  // A token signed by our fixture key must never be accepted by the real route/key.
  await assert.rejects(authenticateTorob(request(good), origin), { status: 401 });
});

test("Torob HTTP handler authenticates first and returns JSON errors without caching", async () => {
  const pair = await generateKeyPair("EdDSA");
  const token = await new SignJWT({ aud: "lapiran.com" }).setProtectedHeader({ alg: "EdDSA" }).setExpirationTime("5m").setNotBefore("-1s").sign(pair.privateKey);
  let calls = 0;
  const handler = createTorobHandler({ origin: () => origin,
    authenticate: (request, base) => authenticateTorob(request, base, Promise.resolve(pair.publicKey)),
    products: async () => { calls++; return { api_version: "torob_api_v3", current_page: 1, total: 0, max_pages: 1, next_cursor: null, products: [] }; },
  });
  const req = (body: string, authenticated = true, contentType = "application/json") => new Request(`${origin}/api/torob/v3/products`, {
    method: "POST", body, headers: { "Content-Type": contentType, ...(authenticated ? { "X-Torob-Token": token, "X-Torob-Token-Version": "1" } : {}) },
  });
  for (const [request, status] of [[req("", false), 401], [req(""), 400], [req("null"), 400], [req("{}"), 400],
    [req('{"page":1}'), 400], [req('{"page":1,"sort":"date_added_desc"}', true, "text/plain"), 400]] as const) {
    const response = await handler(request);
    assert.equal(response.status, status);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(Object.keys(await response.json()), ["error"]);
  }
  assert.equal(calls, 0);
  assert.equal((await handler(req('{"page":1,"sort":"date_added_desc"}'))).status, 200);
  assert.equal(calls, 1);
  assert.equal((await POST(req("{}", false))).status, 401);
  const failing = createTorobHandler({ origin: () => origin, authenticate: async () => {}, products: async () => { throw new Error("private database credentials"); } });
  const failure = await failing(req('{"page":1,"sort":"date_added_desc"}'));
  assert.equal(failure.status, 500);
  assert.ok(!(await failure.text()).includes("credentials"));
});
