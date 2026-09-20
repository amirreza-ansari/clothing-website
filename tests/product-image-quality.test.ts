import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { inspectCatalogPhoto, inspectProductPhoto, isCatalogPhotoSource, isProductPhotoSource } from "../src/lib/product-image-quality";
import { optimizeImageFile } from "../src/lib/image-optimization";
import { catalogPhoto } from "./fixtures/catalog-photo";

test("accepts catalog photos and transparent cutouts without penalizing a colorful product screen", async () => {
  for (const background of ["white", "transparent"] as const) {
    assert.ok(await inspectCatalogPhoto(await catalogPhoto({ background })), background);
  }
  const small = await inspectCatalogPhoto(await catalogPhoto({ width: 600, height: 400 }));
  const large = await inspectCatalogPhoto(await catalogPhoto({ width: 1200, height: 800 }));
  assert.ok(small && large && large.score > small.score);
});

test("rejects busy backgrounds, gray backdrops, desks, cropped products, tiny subjects and low resolution", async () => {
  for (const background of ["busy", "gray", "desk"] as const)
    assert.equal(await inspectCatalogPhoto(await catalogPhoto({ background })), null, background);
  for (const framing of ["cropped", "tiny", "empty"] as const)
    assert.equal(await inspectCatalogPhoto(await catalogPhoto({ framing })), null, framing);
  assert.equal(await inspectCatalogPhoto(await catalogPhoto({ width: 300, height: 200 })), null);
  assert.equal(await inspectCatalogPhoto(await catalogPhoto({ width: 1200, height: 300 })), null);
  assert.equal(await inspectCatalogPhoto(Buffer.from("not a photo")), null);
});

test("excludes editorial sources without excluding manufacturer or retailer product listings", () => {
  for (const [url, title] of [
    ["https://laptopmedia.com/laptop/thinkpad/", "ThinkPad T14"],
    ["https://www.notebookcheck.net/t14.html", "ThinkPad T14"],
    ["https://shop.com/reviews/thinkpad", "ThinkPad T14"],
    ["https://shop.com/article/t14", "ThinkPad T14 hands-on"],
    ["https://shop.com/article/t14", "بررسی لپ‌تاپ لنوو"],
    ["https://psref.lenovo.com/specs/T14.PDF", "ThinkPad T14"],
  ]) assert.equal(isCatalogPhotoSource(url, title), false, url);
  assert.equal(isCatalogPhotoSource("https://www.lenovo.com/product/t14", "ThinkPad T14"), true);
  assert.equal(isCatalogPhotoSource("https://retailer.com/products/t14", "ThinkPad T14"), true);
  assert.equal(isProductPhotoSource("https://laptopmedia.com/review/thinkpad/"), true);
  assert.equal(isProductPhotoSource("https://www.notebookcheck.net/t14.html"), true);
  assert.equal(isProductPhotoSource("https://reddit.com/r/thinkpad"), false);
  assert.equal(isProductPhotoSource("https://psref.lenovo.com/t14.pdf"), false);
});

test("nonwhite photos remain valid fallbacks, while blank, corrupt and undersized images stay excluded", async () => {
  for (const background of ["busy", "gray", "desk"] as const) {
    const quality = await inspectProductPhoto(await catalogPhoto({ background }));
    assert.ok(quality);
    assert.equal(quality.whiteBackground, false);
  }
  const white = await inspectProductPhoto(await catalogPhoto());
  assert.equal(white?.whiteBackground, true);
  assert.equal(await inspectProductPhoto(await catalogPhoto({ framing: "empty" })), null);
  assert.equal(await inspectProductPhoto(await catalogPhoto({ framing: "empty", background: "gray" })), null);
  assert.equal(await inspectProductPhoto(await catalogPhoto({ width: 300, height: 200 })), null);
  assert.equal(await inspectProductPhoto(Buffer.from("invalid")), null);
});

test("white-background imports flatten transparency while normal uploads keep their alpha channel", async () => {
  const input = await catalogPhoto({ background: "transparent" });
  const file = new File([new Uint8Array(input)], "cutout.png", { type: "image/png" });
  const imported = await optimizeImageFile(file, undefined, { whiteBackground: true });
  const regular = await optimizeImageFile(file);
  assert.equal((await sharp(imported.body).metadata()).hasAlpha, false);
  assert.equal((await sharp(regular.body).metadata()).hasAlpha, true);
  const decoded = await sharp(imported.body).raw().toBuffer();
  assert.ok(decoded[0] >= 250 && decoded[1] >= 250 && decoded[2] >= 250);
});
