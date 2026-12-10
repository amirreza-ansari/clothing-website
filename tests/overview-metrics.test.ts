import test from "node:test";
import assert from "node:assert/strict";
import { change, dayKey, fromPersianDate, validRange } from "../src/lib/overview-metrics";

test("Tehran midnight and Persian leap dates retain the correct accounting day", () => {
  assert.equal(dayKey(new Date("2025-03-20T20:30:00Z")), "2025-03-21");
  assert.equal(fromPersianDate("۱۴۰۳/۱۲/۳۰"), "2025-03-20");
  assert.equal(fromPersianDate("١٤٠٤/٠١/٠١"), "2025-03-21");
  assert.equal(fromPersianDate("۱۴۰۲/۱۲/۳۰"), null);
});
test("rejects nonexistent, reversed, future and unbounded reporting periods", () => {
  const today = "2025-03-21";
  assert.ok(validRange(today, today, today));
  for (const [start, end] of [["2025-02-30", today], [today, "2025-03-20"], [today, "2025-03-22"], ["2020-01-01", today]]) assert.equal(validRange(start, end, today), false);
  assert.equal(change(100, 0), null);
  assert.equal(change(0, 100), -100);
});
