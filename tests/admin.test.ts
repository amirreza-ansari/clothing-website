import assert from "node:assert/strict";
import test from "node:test";
import {
  safeLink,
  slugField,
  validateCategoryTree,
  canAdvanceOrder,
  numberField,
} from "../src/lib/admin-validation";
import { validateSiteSection } from "../src/lib/site-validation";
import { defaultSiteContent } from "../src/lib/site-defaults";
test("category hierarchy rejects cycles and deeper-than-three subtrees when moving parents", () => {
  const tree = [
    { id: "a", parentId: null },
    { id: "b", parentId: "a" },
    { id: "c", parentId: "b" },
    { id: "d", parentId: null },
  ];
  assert.throws(() => validateCategoryTree(tree, "a", "c"));
  assert.throws(() => validateCategoryTree(tree, "a", "d"));
  assert.throws(() => validateCategoryTree(tree, "d", "missing"));
  assert.doesNotThrow(() => validateCategoryTree(tree, "c", "d"));
});
test("CMS links reject executable and protocol-relative URLs while allowing Persian slugs", () => {
  for (const bad of [
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
    "http://example.com",
    "data:text/html,hi",
  ])
    assert.throws(() => safeLink(bad));
  assert.equal(safeLink("/category/لپ‌تاپ"), "/category/لپ‌تاپ");
  assert.equal(
    safeLink("https://example.com/image.png"),
    "https://example.com/image.png",
  );
  assert.equal(slugField("Gaming-Laptops"), "gaming-laptops");
  assert.equal(slugField("دسته-جدید"), "دسته-جدید");
  assert.throws(() => slugField("../admin"));
});
test("fulfillment cannot bypass payment or move backwards", () => {
  assert.equal(canAdvanceOrder("processing", "shipped", false), false);
  assert.equal(canAdvanceOrder("processing", "delivered", true), false);
  assert.equal(canAdvanceOrder("shipped", "processing", true), false);
  assert.equal(canAdvanceOrder("canceled", "shipped", true), false);
  assert.equal(canAdvanceOrder("processing", "shipped", true), true);
  assert.equal(canAdvanceOrder("shipped", "delivered", true), true);
});
test("CMS validates structured content and preserves the complete layout", () => {
  assert.deepEqual(
    validateSiteSection("sections", defaultSiteContent.sections),
    { sections: defaultSiteContent.sections },
  );
  assert.throws(() =>
    validateSiteSection("sections", defaultSiteContent.sections.slice(1)),
  );
  assert.throws(() =>
    validateSiteSection(
      "sections",
      defaultSiteContent.sections.map((s) => ({ ...s, id: "hero" })),
    ),
  );
  assert.throws(() =>
    validateSiteSection("pages", [
      { slug: "admin", title: "آزمایش", text: "متن", published: true },
    ]),
  );
  assert.throws(() =>
    validateSiteSection("hero", [
      { ...defaultSiteContent.hero[0], href: "javascript:alert(1)" },
    ]),
  );
  assert.throws(() => validateSiteSection("unknown", []));
  assert.throws(() => numberField(1.5, "ترتیب", 0, 100));
  assert.deepEqual(validateSiteSection("hero", []), { hero: [] });
});

test("media uploads verify file content, not only the browser MIME label", async () => {
  const { matchesImageSignature } = await import("../src/lib/image-signature");
  assert.equal(
    matchesImageSignature(
      Buffer.from("<script>alert(1)</script>"),
      "image/png",
    ),
    false,
  );
  assert.equal(
    matchesImageSignature(
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      "image/png",
    ),
    true,
  );
  assert.equal(matchesImageSignature(Buffer.from("GIF89a"), "image/gif"), true);
  assert.equal(
    matchesImageSignature(Buffer.from("RIFF0000WEBP"), "image/webp"),
    true,
  );
  assert.equal(
    matchesImageSignature(new Uint8Array([255, 216, 255]), "image/jpeg"),
    true,
  );
  assert.equal(matchesImageSignature(new Uint8Array(), "image/png"), false);
});
