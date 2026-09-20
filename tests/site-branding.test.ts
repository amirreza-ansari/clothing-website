import assert from "node:assert/strict";
import test from "node:test";
import { rebrandDisplayContent, rebrandText } from "../src/lib/site-branding";

test("saved store and editorial copy uses Lapiran while preserving links and geography", () => {
  const saved = {
    storeName: "لامرد لپتاپ",
    description: "لامرد لپ‌تاپ؛ فروشگاه لپ‌تاپ در لامرد",
    address: "فارس، لامرد، خیابان معلم",
    email: "support@lamerd.example",
    navigation: [{ label: "مجله لامرد", href: "/pages/lamerd-laptop" }],
    pages: [{ slug: "lamerd-laptop", text: "به لامرد لپ تاپ خوش آمدید." }],
    body: { type: "paragraph", content: [{ type: "text", text: "Lamerd Laptop" }] },
    author: "تحریریه لامرد لپ‌تاپ",
    authorBio: "تحریریه لامرد؛ راهنمای خرید در لامرد",
    updatedAt: new Date("2026-09-20T00:00:00Z"),
  };
  const result = rebrandDisplayContent(saved);

  assert.equal(result.storeName, "لپ ایران");
  assert.equal(result.description, "لپ ایران؛ فروشگاه لپ‌تاپ در لامرد");
  assert.equal(result.navigation[0].label, "مجله لپ ایران");
  assert.equal(result.pages[0].text, "به لپ ایران خوش آمدید.");
  assert.equal(result.body.content[0].text, "Lapiran");
  assert.equal(result.author, "تحریریه لپ ایران");
  assert.equal(result.authorBio, "تحریریه لپ ایران؛ راهنمای خرید در لامرد");
  assert.equal(result.address, saved.address);
  assert.equal(result.email, saved.email);
  assert.equal(result.navigation[0].href, saved.navigation[0].href);
  assert.equal(result.pages[0].slug, saved.pages[0].slug);
  assert.equal(result.updatedAt, saved.updatedAt);
  assert.equal(saved.storeName, "لامرد لپتاپ");
  assert.deepEqual(rebrandDisplayContent(result), result);
});

test("ordinary laptop descriptions and custom store names remain intact", () => {
  assert.equal(rebrandText("خرید لپ‌تاپ ایسوس در لامرد"), "خرید لپ‌تاپ ایسوس در لامرد");
  assert.deepEqual(rebrandDisplayContent({ storeName: "فروشگاه سفارشی", blog: null }), {
    storeName: "فروشگاه سفارشی", blog: null,
  });
});
