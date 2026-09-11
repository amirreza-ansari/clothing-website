import assert from "node:assert/strict";
import test from "node:test";
import { calculateDynamicPrice, serializePricing } from "../src/lib/pricing";

test("calculates dynamic Toman price with rounding and markup", () => {
  assert.equal(calculateDynamicPrice(1200, 46140, 0), 55368000);
  assert.equal(calculateDynamicPrice(1200, 46140, 10), 60904800);
  assert.equal(calculateDynamicPrice(0, 46140, 10), 0);
});

test("serializes Mongoose pricing metadata into plain values", () => {
  assert.deepEqual(
    serializePricing({
      mode: "dynamic",
      currency: "AED",
      foreignPrice: "2500",
      markupPercent: "5",
      fxRate: "12345",
      fxUpdatedAt: new Date("2026-09-12T08:00:00.000Z"),
    }),
    {
      mode: "dynamic",
      currency: "AED",
      foreignPrice: 2500,
      markupPercent: 5,
      fxRate: 12345,
      fxUpdatedAt: "2026-09-12T08:00:00.000Z",
    },
  );
});

test("defaults invalid pricing fields safely", () => {
  assert.deepEqual(serializePricing(null), {
    mode: "fixed",
    currency: null,
    foreignPrice: 0,
    markupPercent: 0,
    fxRate: null,
    fxUpdatedAt: null,
  });
});
