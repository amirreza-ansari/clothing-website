import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { optimizeImageFile } from "../src/lib/image-optimization";

test("resizes photographic uploads and returns savings metadata", async () => {
  const input = await sharp({
    create: {
      width: 3000,
      height: 1500,
      channels: 3,
      background: { r: 30, g: 120, b: 220 },
    },
  })
    .jpeg({ quality: 95 })
    .toBuffer();

  const result = await optimizeImageFile(
    new File([input], "laptop.jpg", { type: "image/jpeg" }),
    { maxLongEdge: 1000, quality: 82 },
  );

  assert.equal(result.contentType, "image/webp");
  assert.equal(result.extension, ".webp");
  assert.equal(result.width, 1000);
  assert.equal(result.height, 500);
  assert.equal(result.originalBytes, input.byteLength);
  assert.equal(result.optimizedBytes, result.body.byteLength);
  assert.ok(result.optimizedBytes < result.originalBytes);
  assert.ok(result.savingsPercent > 0);
});

test("compresses transparent PNG assets to target size while preserving alpha", async () => {
  const input = await sharp({
    create: {
      width: 2400,
      height: 1200,
      channels: 4,
      background: { r: 255, g: 107, b: 0, alpha: 0.5 },
    },
  })
    .png()
    .toBuffer();

  const result = await optimizeImageFile(
    new File([input], "logo.png", { type: "image/png" }),
    { maxLongEdge: 800, quality: 82 },
  );

  assert.equal(result.contentType, "image/webp");
  assert.equal(result.extension, ".webp");
  assert.equal(result.width, 800);
  assert.equal(result.height, 400);
  assert.ok(result.optimizedBytes <= 300 * 1024);
  assert.equal((await sharp(result.body).metadata()).hasAlpha, true);
});

test("rejects a forged MIME type before publishing bytes", async () => {
  await assert.rejects(
    optimizeImageFile(
      new File([Buffer.from("not-an-image")], "bad.png", { type: "image/png" }),
    ),
    /محتوای فایل یک تصویر پشتیبانی‌شده نیست/,
  );
});

test("accepts baseline, progressive, and CMYK JPEGs regardless of browser MIME hints", async () => {
  const source = sharp({ create: { width: 80, height: 40, channels: 3, background: "orange" } });
  const inputs = [
    await source.clone().jpeg().toBuffer(),
    await source.clone().jpeg({ progressive: true }).toBuffer(),
    await source.clone().toColourspace("cmyk").jpeg().toBuffer(),
  ];
  for (const input of inputs) {
    for (const type of ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "", "application/octet-stream"]) {
      const result = await optimizeImageFile(new File([input], "laptop.JPEG", { type }));
      assert.equal(result.contentType, "image/webp", type);
      assert.equal(result.width, 80);
      assert.equal(result.height, 40);
      assert.equal((await sharp(result.body).metadata()).format, "webp");
    }
  }
});

test("recognizes downloaded images saved with a JPEG filename and MIME label", async () => {
  const source = sharp({ create: { width: 80, height: 40, channels: 4, background: "transparent" } });
  for (const format of ["png", "webp", "avif", "gif"] as const) {
    const input = await source.clone().toFormat(format).toBuffer();
    const result = await optimizeImageFile(new File([input], "download.jpeg", { type: "image/jpeg" }));
    assert.equal(result.contentType, "image/webp", format);
    assert.equal(result.width, 80);
    assert.equal(result.height, 40);
  }
});

test("still rejects empty, oversized, unsupported, and corrupt uploads", async () => {
  await assert.rejects(optimizeImageFile(new File([], "empty.jpg")), /خالی/);
  await assert.rejects(optimizeImageFile(new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.jpg")), /۱۰ مگابایت/);
  const tiff = await sharp({ create: { width: 20, height: 10, channels: 3, background: "red" } }).tiff().toBuffer();
  for (const bytes of [
    tiff,
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><rect width="20" height="10"/></svg>'),
    Buffer.from("<html>not an image</html>"),
  ]) {
    await assert.rejects(optimizeImageFile(new File([bytes], "fake.jpeg", { type: "image/jpeg" })), /تصویر پشتیبانی‌شده نیست/);
  }
  await assert.rejects(optimizeImageFile(new File([new Uint8Array([255, 216, 255, 0])], "broken.jpeg", { type: "image/jpeg" })), /تصویر قابل پردازش نیست/);
});

test("preserves animated GIF content even when mislabeled as JPEG, and rejects animated WebP", async () => {
  const frames = await Promise.all(["red", "blue"].map((background) =>
    sharp({ create: { width: 20, height: 10, channels: 3, background } }).png().toBuffer()));
  const gif = await sharp(frames, { join: { animated: true } }).gif({ delay: [100, 100], loop: 0 }).toBuffer();
  const result = await optimizeImageFile(new File([gif], "animation.jpg", { type: "image/jpeg" }));
  assert.equal(result.contentType, "image/gif");
  assert.deepEqual(result.body, gif);
  assert.equal((await sharp(result.body, { animated: true }).metadata()).pages, 2);
  const webp = await sharp(gif, { animated: true }).webp().toBuffer();
  await assert.rejects(optimizeImageFile(new File([webp], "animation.gif", { type: "image/gif" })), /برای تصویر متحرک از فرمت GIF/);
});

// Deterministic high-detail pixels force the size-search path (flat colors do not).
async function detailedImage(alpha = false) {
  const channels = alpha ? 4 : 3;
  const data = Buffer.alloc(1400 * 1000 * channels);
  let seed = 123456789;
  for (let index = 0; index < data.length; index++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[index] = alpha && index % channels === 3 ? 128 : seed >>> 24;
  }
  const source = sharp(data, { raw: { width: 1400, height: 1000, channels } });
  return alpha ? source.png().toBuffer() : source.jpeg({ quality: 95 }).toBuffer();
}

for (const alpha of [false, true]) {
  test(`detailed ${alpha ? "transparent PNG" : "JPEG"} exceeds one-pass budget and fits 300 KB`, async () => {
    const input = await detailedImage(alpha);
    assert.ok(input.length > 1024 * 1024);
    const singlePass = await sharp(input).webp({ quality: 82 }).toBuffer();
    assert.ok(singlePass.length > 300 * 1024);
    const result = await optimizeImageFile(new File([input], alpha ? "detail.png" : "detail.jpg", {
      type: alpha ? "image/png" : "image/jpeg",
    }));
    assert.ok(result.optimizedBytes <= 300 * 1024);
    assert.equal(result.targetMet, true);
    assert.ok(result.savingsPercent >= 75);
    assert.ok(result.width >= 640 && result.width <= 1400);
    assert.ok(Math.abs(result.width / result.height - 1.4) < 0.01);
    assert.equal((await sharp(result.body).metadata()).hasAlpha, alpha);
  });
}

test("respects a custom 100 KB budget and saved legacy quality/dimensions", async () => {
  const input = await detailedImage();
  const result = await optimizeImageFile(new File([input], "detail.jpg", { type: "image/jpeg" }), {
    maxLongEdge: 1800, quality: 90, targetBytes: 100 * 1024,
  });
  assert.ok(result.optimizedBytes <= 100 * 1024);
  assert.equal(result.targetBytes, 100 * 1024);
  assert.equal(result.targetMet, true);
});

test("never upscales and respects EXIF orientation before discarding metadata", async () => {
  const input = await sharp({ create: { width: 200, height: 100, channels: 3, background: "red" } })
    .jpeg().withMetadata({ orientation: 6 }).toBuffer();
  const result = await optimizeImageFile(new File([input], "portrait.jpg", { type: "image/jpeg" }));
  assert.equal(result.width, 100);
  assert.equal(result.height, 200);
  assert.equal((await sharp(result.body).metadata()).orientation, undefined);
});

test("corrupt image with a valid signature is a user-facing validation failure", async () => {
  await assert.rejects(optimizeImageFile(new File([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0]),
  ], "truncated.png", { type: "image/png" })), /تصویر قابل پردازش نیست/);
});

test("settings default legacy documents to 300 KB and validate saved targets", async () => {
  const { normalizeImageOptimizationSettings } = await import("../src/lib/image-optimization-settings");
  const { validateSiteSection } = await import("../src/lib/site-validation");
  const { defaultSiteContent } = await import("../src/lib/site-defaults");
  const legacy = { maxLongEdge: 1600, quality: 90 };
  assert.deepEqual(normalizeImageOptimizationSettings(legacy), { ...legacy, targetBytes: 300 * 1024 });
  assert.equal(normalizeImageOptimizationSettings({ targetBytes: NaN }).targetBytes, 300 * 1024);
  const saved = validateSiteSection("settings", { ...defaultSiteContent, imageOptimization: { ...legacy, targetBytes: 100 * 1024 } });
  assert.equal(saved.imageOptimization?.targetBytes, 100 * 1024);
  for (const targetBytes of [0, -1, 50 * 1024, 2 * 1024 * 1024, 102400.5]) {
    assert.throws(() => validateSiteSection("settings", {
      ...defaultSiteContent, imageOptimization: { ...legacy, targetBytes },
    }));
  }
});

test("storage uploads only optimized bytes and preserves old objects when usage cannot be checked", async (t) => {
  const { s3 } = await import("../src/lib/s3");
  const { uploadProductImage, replaceProductImage } = await import("../src/lib/storage-helper");
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  const values = {
    LIARA_ENDPOINT: "https://storage.example.test", LIARA_BUCKET_NAME: "test-bucket",
    LIARA_ACCESS_KEY: "test-key", LIARA_SECRET_KEY: "test-secret", LIARA_PUBLIC_BASE_URL: "https://images.example.test",
    MONGODB_URI: "",
  };
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  Object.assign(process.env, values);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  });
  const commands: unknown[] = [];
  t.mock.method(s3, "send", async (command: unknown) => { commands.push(command); return {}; });
  const input = await detailedImage();
  const image = await uploadProductImage(new File([input], "detail.jpg", { type: "image/jpeg" }), "detail.jpg", "content", { targetBytes: 100 * 1024 });
  const command = commands[0];
  assert.ok(command instanceof PutObjectCommand);
  assert.ok(Buffer.isBuffer(command.input.Body));
  assert.ok(command.input.Body.length <= 100 * 1024);
  assert.equal(command.input.ContentType, "image/webp");
  assert.match(image.key, /^content\/.*\.webp$/);
  assert.equal(image.optimization.optimizedBytes, command.input.Body.length);
  assert.equal(image.optimization.targetMet, true);

  commands.length = 0;
  await assert.rejects(replaceProductImage(new File(["bad"], "bad.png", { type: "image/png" }), "bad.png", "products/old.png"));
  assert.equal(commands.length, 0);
  await replaceProductImage(new File([input], "detail.jpg", { type: "image/jpeg" }), "detail.jpg", "products/old.png");
  assert.ok(commands[0] instanceof PutObjectCommand);
  // Without a database connection, usage is unknown: retain the old object.
  // The integration suite covers deletion of unreferenced files.
  assert.equal(commands.length, 1);
});
