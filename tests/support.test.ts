import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSupportMessageFormData } from "../src/lib/support-validation";
import { s3 } from "../src/lib/s3";
import { deleteStorageObject, uploadSupportAttachment } from "../src/lib/storage-helper";

function form(values: Record<string, string> = {}, files: File[] = []) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  for (const file of files) data.append("files", file);
  return data;
}

test("support messages accept Persian text, emojis, and an optional order reference", () => {
  const parsed = parseSupportMessageFormData(form({ body: "سلام 😊", orderId: "507f1f77bcf86cd799439011" }));
  assert.equal(parsed.body, "سلام 😊");
  assert.equal(parsed.orderId, "507f1f77bcf86cd799439011");
  assert.equal(parsed.files.length, 0);
});

test("new support tickets require a subject and message content", () => {
  assert.throws(() => parseSupportMessageFormData(form({ body: "پیام" }), true), /موضوع/);
  assert.throws(() => parseSupportMessageFormData(form({ subject: "موضوع" }), true), /متن پیام/);
  assert.throws(() => parseSupportMessageFormData(form({ subject: "موضوع", body: "" }, [
    new File(["x"], "one.txt", { type: "text/plain" }),
    new File(["x"], "two.txt", { type: "text/plain" }),
    new File(["x"], "three.txt", { type: "text/plain" }),
    new File(["x"], "four.txt", { type: "text/plain" }),
    new File(["x"], "five.txt", { type: "text/plain" }),
    new File(["x"], "six.txt", { type: "text/plain" }),
  ]), true), /حداکثر/);
});

test("support attachments use the existing Liara bucket and delete by key", async (t) => {
  const previous = { endpoint: process.env.LIARA_ENDPOINT, bucket: process.env.LIARA_BUCKET_NAME, access: process.env.LIARA_ACCESS_KEY, secret: process.env.LIARA_SECRET_KEY };
  process.env.LIARA_ENDPOINT = "https://storage.example.test";
  process.env.LIARA_BUCKET_NAME = "lapiran-bucket";
  process.env.LIARA_ACCESS_KEY = "access";
  process.env.LIARA_SECRET_KEY = "secret";
  const commands: unknown[] = [];
  t.mock.method(s3, "send", async (command: unknown) => { commands.push(command); return {}; });
  const uploaded = await uploadSupportAttachment(new File(["hello"], "receipt.txt", { type: "text/plain" }));
  assert.match(uploaded.key, /^support\//);
  assert.equal(uploaded.url, `https://storage.example.test/lapiran-bucket/${uploaded.key}`);
  await deleteStorageObject(uploaded.key, ["support/"]);
  assert.equal(commands.length, 2);
  process.env.LIARA_ENDPOINT = previous.endpoint;
  process.env.LIARA_BUCKET_NAME = previous.bucket;
  process.env.LIARA_ACCESS_KEY = previous.access;
  process.env.LIARA_SECRET_KEY = previous.secret;
});
