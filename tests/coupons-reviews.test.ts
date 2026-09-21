import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { calculateCouponDiscount, normalizeCouponCode, validateCouponRules, type CouponRules } from "../src/lib/coupon-rules";
import { validateReviewInput, submitProductReview } from "../src/lib/reviews";
import { ReviewModel } from "../src/models/Review";

const rules: CouponRules = { kind: "percent", value: 10, minSubtotal: 0, maxDiscount: null, startsAt: null, expiresAt: null, isActive: true };

test("coupon codes normalize case, surrounding whitespace and Persian/Arabic digits", () => {
  assert.equal(normalizeCouponCode(" lapiran۱۰ "), "LAPIRAN10");
  assert.equal(normalizeCouponCode("SALE١٢"), "SALE12");
  for (const value of [null, {}, "$where", "A", "a".repeat(41), "sale 10", "کد"]) assert.throws(() => normalizeCouponCode(value));
});

test("coupon discounts round down, obey caps and cannot discount more than the merchandise", () => {
  assert.equal(calculateCouponDiscount(rules, 10009), 1000);
  assert.equal(calculateCouponDiscount({ ...rules, maxDiscount: 500 }, 10000), 500);
  assert.equal(calculateCouponDiscount({ ...rules, kind: "fixed", value: 20000 }, 10000), 10000);
  assert.equal(calculateCouponDiscount({ ...rules, value: 100 }, 10000), 10000);
  assert.throws(() => calculateCouponDiscount(rules, 0));
  assert.throws(() => calculateCouponDiscount(rules, 0.5));
  assert.throws(() => calculateCouponDiscount(rules, 1), /تخفیفی ندارد/);
});

test("coupon eligibility enforces activation, minimum spend and date boundaries", () => {
  const now = new Date("2026-09-21T10:00:00Z");
  assert.throws(() => calculateCouponDiscount({ ...rules, isActive: false }, 10000, now));
  assert.throws(() => calculateCouponDiscount({ ...rules, minSubtotal: 10001 }, 10000, now), /حداقل خرید/);
  assert.equal(calculateCouponDiscount({ ...rules, minSubtotal: 10000, startsAt: now }, 10000, now), 1000);
  assert.throws(() => calculateCouponDiscount({ ...rules, startsAt: new Date(now.getTime() + 1) }, 10000, now));
  assert.throws(() => calculateCouponDiscount({ ...rules, expiresAt: now }, 10000, now));
});

test("invalid monetary values and date ranges are rejected", () => {
  for (const value of [0, -1, 101, Infinity, NaN, 1.5]) assert.throws(() => validateCouponRules({ ...rules, value }));
  assert.throws(() => validateCouponRules({ ...rules, maxDiscount: -1 }));
  assert.throws(() => validateCouponRules({ ...rules, minSubtotal: NaN }));
  assert.throws(() => validateCouponRules({ ...rules, expiresAt: new Date("invalid") }));
  assert.throws(() => validateCouponRules({ ...rules, startsAt: new Date(2), expiresAt: new Date(1) }));
});

test("review input rejects invalid product IDs, fractional stars and empty/oversized text", () => {
  const valid = { productId: new Types.ObjectId().toString(), rating: 5, comment: "  محصول خوبی است  " };
  assert.equal(validateReviewInput(valid).comment, "محصول خوبی است");
  for (const rating of [0, 6, 2.5, NaN, "5", null]) assert.throws(() => validateReviewInput({ ...valid, rating }));
  for (const comment of [" ", "ab", "a".repeat(2001), {}, null]) assert.throws(() => validateReviewInput({ ...valid, comment }));
  assert.throws(() => validateReviewInput({ ...valid, productId: "missing" }));
  const model = new ReviewModel({ ...valid, userId: new Types.ObjectId(), rating: 2.5 });
  assert.ok(model.validateSync()?.errors.rating);
});

test("anonymous users cannot submit a review even with valid input", async () => {
  await assert.rejects(submitProductReview(null, { productId: new Types.ObjectId().toString(), rating: 5, comment: "دیدگاه آزمایشی" }), { status: 401 });
});
