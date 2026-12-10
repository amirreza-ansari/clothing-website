import test from "node:test";
import assert from "node:assert/strict";
import { rankLaptops, parseBudget, ssdGigabytes } from "../src/lib/catalog/laptop-advisor";
import { findLaptops, indexLaptops, type FinderFilters, type Laptop } from "../src/lib/catalog/laptop-fit";

const base: Laptop = { name:"مدل تست", slug:"base", brand:"ASUS", finalPrice:100, image:"", warranty:"", colors:["black", "#000000"],
  specs:{ram:16,gpu:"RTX 4060",storage:"SSD",screenSize:15,cpu:"Core i7"} };
test("gaming respects graphics, memory, exact preferences and the final-price ceiling", () => {
  const items = [base, {...base,slug:"office",specs:{...base.specs,gpu:"Intel UHD"}}, {...base,slug:"unknown",specs:{...base.specs,ram:0}},
    {...base,slug:"costly",finalPrice:101}, {...base,slug:"wrong-brand",brand:"HP"}, {...base,slug:"cheapest",finalPrice:85}];
  const index = indexLaptops(items);
  assert.deepEqual(findLaptops(index,{usage:"gaming",max:100,choices:{brand:"ASUS",screenSize:"15"}}).matches.map(row => row.slug), ["cheapest","base"]);
  assert.deepEqual(findLaptops(index,{usage:"gaming",max:80}).matches, []);
});

const index = indexLaptops([
  base,
  {...base, slug:"hp32", brand:"HP", finalPrice:130, specs:{...base.specs, ram:32, attributes:[{label:"پنل",value:"OLED"}]}},
  {...base, slug:"hp8", brand:"HP", finalPrice:70, specs:{...base.specs, ram:8, gpu:"Intel UHD"}},
  {...base, slug:"other", brand:"Dell", finalPrice:45, colors:[], specs:{...base.specs, ram:0, gpu:"", screenSize:0}},
  {...base, slug:"unpriced", brand:"MSI", finalPrice:0},
]);
function options(filters: FinderFilters, key: string) {
  return findLaptops(index, filters).facets.find(facet => facet.key === key)?.options ?? [];
}

test("budget, brand and usage narrow the other choices in either order", () => {
  assert.deepEqual(options({min:70,max:100},"brand"), [["ASUS",1],["HP",1]]);
  assert.deepEqual(options({min:70,max:100},"ram"), [["8",1],["16",1]]);
  assert.deepEqual(options({min:70,max:100,choices:{brand:"HP"}},"ram"), [["8",1]]);
  assert.deepEqual(options({max:100,choices:{ram:"16"}},"brand"), [["ASUS",1]]);
  assert.deepEqual(options({max:100,usage:"gaming"},"brand"), [["ASUS",1]]);
  assert.deepEqual(options({choices:{brand:"HP"}},"attribute:پنل"), [["OLED",1]]);
  assert.deepEqual(options({choices:{brand:"ASUS"}},"attribute:پنل"), []);
  assert.deepEqual(options({choices:{brand:"ASUS"}},"colors"), [["مشکی",1]]);
  assert.deepEqual(findLaptops(index,{choices:{brand:"Dell"}}).matches.map(item => item.slug), ["other"]);
  assert.deepEqual(options({choices:{brand:"Dell"}},"ram"), []);
  assert.deepEqual(findLaptops(index,{choices:{brand:"HP"}}).minimums, [70,130]);
  assert.deepEqual(findLaptops(index,{min:100, choices:{brand:"HP"}}).minimums, [70,100,130]);
});

test("switching any displayed option yields exactly its advertised count", () => {
  for (const filters of [{}, {max:100}, {min:70,usage:"gaming"}, {choices:{brand:"HP",ram:"32"}}] as FinderFilters[]) {
    const {facets, minimums, maximums, availableUses} = findLaptops(index, filters);
    for (const {key,options} of facets) for (const [value,count] of options) {
      assert.ok(count > 0);
      assert.equal(findLaptops(index,{...filters, choices:{...filters.choices,[key]:value}}).matches.length,count);
    }
    for (const min of minimums) assert.ok(findLaptops(index,{...filters,min}).matches.length);
    for (const max of maximums) assert.ok(findLaptops(index,{...filters,max}).matches.length);
    for (const usage of availableUses) assert.ok(findLaptops(index,{...filters,usage}).matches.length);
  }
});

test("budget accepts local digits and separators without treating invalid input as unlimited", () => {
  for (const value of ["۴۰٬۰۰۰٬۰۰۰", "٤٠,٠٠٠,٠٠٠", "40000000"]) assert.equal(parseBudget(value), 40_000_000);
  for (const value of ["۴۰ میلیون", "۱٫۵", "-1", "۰", "۱۲٬۳۴", "1e8"]) assert.equal(parseBudget(value), null);
  assert.equal(parseBudget(" "), undefined);
});

test("only explicitly identified SSD capacities count", () => {
  assert.equal(ssdGigabytes("۲۵۶ گیگابایت SSD + ۱ ترابایت HDD"), 256);
  assert.equal(ssdGigabytes("SSD ٠٫٥ ترابایت"), 500);
  assert.equal(ssdGigabytes("512GB NVMe + 1TB SSD"), 1512);
  for (const value of ["1TB HDD", "SSD", "1TB", "256GB SSD / 1TB HDD", "256GB یا 512GB SSD"])
    assert.equal(ssdGigabytes(value), undefined);
});

test("priority changes the winner and the reason without changing eligibility", () => {
  const compact = { ...base, slug: "compact", finalPrice: 95, specs: { ...base.specs, screenSize: 13.5, storage: "256GB SSD + 1TB HDD" } };
  const capacity = { ...base, slug: "capacity", finalPrice: 100, specs: { ...base.specs, ram: 32, storage: "1TB SSD" } };
  const missing = { ...base, slug: "missing", finalPrice: 70, specs: { ...base.specs, screenSize: 0, storage: "SSD" } };
  const outOfBudget = { ...capacity, slug: "over", finalPrice: 101 };
  const { matches } = findLaptops(indexLaptops([missing, compact, capacity, outOfBudget]), { usage: "code", max: 100 });
  assert.equal(rankLaptops(matches)[0].item.slug, "missing");
  const byScreen = rankLaptops(matches, "screen");
  assert.deepEqual(byScreen.map(row => row.item.slug), ["compact", "capacity", "missing"]);
  assert.match(byScreen[0].reason, /۱۳٫۵ اینچ.*۲۵ تومان/);
  assert.match(byScreen[2].reason, /مشخص نیست/);
  assert.match(rankLaptops(matches, "ram")[0].reason, /۳۲ گیگابایت رم.*۳۰ تومان/);
  const bySSD = rankLaptops(matches, "ssd");
  assert.deepEqual(bySSD.map(row => row.item.slug), ["capacity", "compact", "missing"]);
  assert.match(bySSD[1].reason, /۲۵۶ گیگابایت/);
  const ties = rankLaptops([capacity, { ...capacity, slug: "aaa" }, { ...capacity, slug: "zzz", finalPrice: 99 }], "ram");
  assert.deepEqual(ties.map(row => row.item.slug), ["zzz", "aaa", "capacity"]);
});

test("recovery previews a single effective change and never changes the original matches", () => {
  const filters = { max: 80, choices: { brand: "ASUS" } };
  const empty = findLaptops(index, filters);
  assert.deepEqual(empty.matches, []);
  assert.deepEqual(empty.suggestion, { kind: "remove", key: "brand", count: 2 });
  assert.equal(findLaptops(index, { max: 80 }).matches.length, empty.suggestion?.count);
  const budget = findLaptops(index, { usage: "gaming", max: 80 }).suggestion;
  assert.deepEqual(budget, { kind: "budget", max: 100, extra: 20, count: 1 });
  assert.equal(findLaptops(index, { usage: "gaming", max: 100 }).matches.length, budget?.count);
  assert.equal(findLaptops(index, { usage: "gaming", max: 60, choices: { brand: "Dell" } }).suggestion, undefined);
});
