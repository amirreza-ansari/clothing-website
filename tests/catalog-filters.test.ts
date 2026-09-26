import assert from "node:assert/strict";
import test from "node:test";
import { configureProperties, parseFilterSettings, parsePropertySelections, type PropertyFacet } from "../src/lib/catalog/filter-config";
import { colorOption } from "../src/lib/product-colors";

const discovered: PropertyFacet[] = [
  { key: "attribute:نوع چاپ", label: "نوع چاپ", options: [{ value: "لیزری", label: "لیزری", count: 2 }, { value: "جوهری", label: "جوهری", count: 1 }] },
  { key: "attribute:اتصال", label: "اتصال", options: [{ value: "USB, Wi-Fi", label: "USB, Wi-Fi", count: 1 }] },
];
test("category settings rename, order and hide properties while retaining new product values", () => {
  const settings = parseFilterSettings({ autoDiscover: true, rules: [
    { key: "attribute:نوع چاپ", label: "فناوری چاپ", enabled: true, values: ["جوهری", "جدید"] },
    { key: "attribute:اتصال", label: "اتصال", enabled: false, values: [] },
  ] });
  const result = configureProperties(discovered, settings);
  assert.equal(result.length, 1);
  assert.equal(result[0].label, "فناوری چاپ");
  assert.deepEqual(result[0].options.map((option) => [option.value, option.count]), [["جوهری", 1], ["جدید", 0], ["لیزری", 2]]);
  assert.equal(configureProperties(discovered, { autoDiscover: false, rules: [] }).length, 0);
  assert.deepEqual(configureProperties(discovered), discovered);
});
test("repeated properties preserve commas, dollar signs and separate attribute names", () => {
  const params = new URLSearchParams();
  params.append("filter.attribute:اتصال", "USB, Wi-Fi");
  params.append("filter.attribute:اتصال", "$gt");
  params.append("filter.attribute:اتصال", "USB, Wi-Fi");
  params.set("filter.$where", "evil");
  assert.deepEqual(parsePropertySelections(params), [{ key: "attribute:اتصال", values: ["USB, Wi-Fi", "$gt"] }]);
});
test("filter configuration rejects malformed, duplicate and unbounded inputs", () => {
  for (const input of [null, {}, { autoDiscover: true, rules: [{ key: "$where" }] },
    { autoDiscover: true, rules: Array(101).fill({}) },
    { autoDiscover: true, rules: Array(2).fill({ key: "spec:ram", label: "رم", enabled: true, values: [] }) },
    { autoDiscover: true, rules: [{ key: "spec:ram", label: "رم", enabled: true, values: ["x".repeat(301)] }] },
  ]) assert.throws(() => parseFilterSettings(input));
});
test("arbitrary product colors have safe swatches, Persian names and case-insensitive keys", () => {
  assert.equal(colorOption("#AbC123").value, "#abc123");
  assert.equal(colorOption("#ABC").swatch, "#aabbcc");
  assert.equal(colorOption("white").label, "سفید");
  assert.equal(colorOption("#9E9E9E").label, "خاکستری");
  assert.equal(colorOption("سفید").swatch, "#ffffff");
  assert.equal(colorOption("url(https://example.com)").swatch, "#94a3b8");
});
