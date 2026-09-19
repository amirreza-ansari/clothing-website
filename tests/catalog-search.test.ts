import assert from "node:assert/strict";
import test from "node:test";
import { productSearchConditions } from "../src/lib/catalog/search";

function matches(query: string, product: { name: string; slug: string; brand: string }) {
  return productSearchConditions(query).every(({ $or }) => $or.some((condition) =>
    Object.entries(condition).some(([field, regex]) => regex.test(product[field as keyof typeof product]))));
}
const product = { name: "کیبورد مدل ۱۲۳", brand: "ASUS", slug: "keyboard-123" };
test("catalog search matches words across fields and Persian keyboard variants", () => {
  assert.equal(matches("ASUS كيبورد 123", product), true);
  assert.equal(matches("كيبورد ١٢٣", product), true);
  assert.equal(matches("کیبورد\u200c۱۲۳", product), true);
  assert.equal(matches("کیبورد Lenovo", product), false);
});
test("catalog search treats regular expressions as literal text and bounds input", () => {
  for (const query of [".*", "[", "(a+)+$", "\\", "$", "ASUS|Lenovo"]) assert.equal(matches(query, product), false);
  assert.deepEqual(productSearchConditions("   \u200c   "), []);
  assert.equal(productSearchConditions("word ".repeat(200)).length, 8);
  assert.ok(productSearchConditions("a".repeat(500))[0].$or[0].name!.source.length <= 120);
});
