import assert from "node:assert/strict";
import test from "node:test";
import { detectImageType } from "../src/lib/image-signature";

test("recognizes AVIF compatible brands beyond the first 32 bytes", () => {
  const box = Buffer.alloc(40);
  box.writeUInt32BE(box.length);
  box.write("ftypmif1", 4);
  box.write("miafMA1BMA1Aheicavif", 16);
  assert.equal(detectImageType(box), "image/avif");
  box.writeUInt32BE(32);
  assert.equal(detectImageType(box), null, "brands outside ftyp cannot identify AVIF");
  box.writeUInt32BE(44);
  assert.equal(detectImageType(box), null, "truncated boxes are rejected");
});

test("does not identify arbitrary or unaligned AVIF text as an image", () => {
  assert.equal(detectImageType(Buffer.from("not an avif image")), null);
  const box = Buffer.alloc(32);
  box.writeUInt32BE(box.length);
  box.write("ftypmif1", 4);
  box.write("avif", 17);
  assert.equal(detectImageType(box), null);
});
