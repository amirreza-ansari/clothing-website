import assert from "node:assert/strict";
import test from "node:test";
import { formatNumber, formatToman } from "../src/lib/format";

test("formats Persian grouped numbers", () => {
  assert.equal(formatNumber(0), "۰");
  assert.equal(formatNumber(12500000), "۱۲٬۵۰۰٬۰۰۰");
});

test("formats Toman prices without Rial conversion", () => {
  assert.equal(formatToman(12500000), "۱۲٬۵۰۰٬۰۰۰ تومان");
});

test("rejects non-finite values", () => {
  assert.throws(() => formatNumber(Number.NaN), RangeError);
});
