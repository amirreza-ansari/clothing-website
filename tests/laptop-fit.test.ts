import test from "node:test";
import assert from "node:assert/strict";
import { matchingLaptops, usages, type Laptop } from "../src/lib/catalog/laptop-fit";

const base: Laptop = { name:"مدل تست", slug:"base", brand:"ASUS", finalPrice:100, image:"", warranty:"",
  specs:{ram:16,gpu:"RTX 4060",storage:"SSD",screenSize:15,cpu:"Core i7"} };
test("gaming respects graphics, memory, exact preferences and the final-price ceiling", () => {
  const items = [base, {...base,slug:"office",specs:{...base.specs,gpu:"Intel UHD"}}, {...base,slug:"unknown",specs:{...base.specs,ram:0}},
    {...base,slug:"costly",finalPrice:101}, {...base,slug:"wrong-brand",brand:"HP"}, {...base,slug:"cheapest",finalPrice:85}];
  const usage = usages.find(entry => entry.id === "gaming")!;
  assert.deepEqual(matchingLaptops(items,usage,100,{brand:"ASUS",screenSize:"15"}).map(row => row.slug), ["cheapest","base"]);
  assert.deepEqual(matchingLaptops(items,usage,80,{}), []);
});
