import assert from "node:assert/strict";
import test from "node:test";
import { fetchJson, RequestError } from "../src/lib/http";
import { AppError, publicError } from "../src/lib/errors";

const isList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");

test("request handling distinguishes a valid empty result from failed or malformed responses", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json([]);
    assert.deepEqual(await fetchJson("/products", isList), []);
    globalThis.fetch = async () => Response.json({ error: "database password" }, { status: 500 });
    await assert.rejects(fetchJson("/products", isList), (error: unknown) => error instanceof RequestError && error.status === 500 && !error.message.includes("password"));
    globalThis.fetch = async () => Response.json({ products: "broken" });
    await assert.rejects(fetchJson("/products", isList), RequestError);
    globalThis.fetch = async () => new Response("<html>bad gateway</html>");
    await assert.rejects(fetchJson("/products", isList), RequestError);
  } finally { globalThis.fetch = original; }
});

test("read requests time out and respect caller cancellation", async () => {
  const original = globalThis.fetch;
  const keepAlive = setInterval(() => {}, 100);
  try {
    globalThis.fetch = (_url, options) => new Promise((_resolve, reject) => {
      const signal = options?.signal;
      if (signal?.aborted) { reject(signal.reason); return; }
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
    await assert.rejects(fetchJson("/slow", isList, undefined, 5), /طول کشید/);
    const controller = new AbortController();
    const pending = fetchJson("/cancelled", isList, controller.signal);
    controller.abort();
    await assert.rejects(pending, (error: unknown) => error instanceof DOMException && error.name === "AbortError");
  } finally { clearInterval(keepAlive); globalThis.fetch = original; }
});

test("only classified application errors expose their messages", () => {
  assert.deepEqual(publicError(new AppError("موجودی کافی نیست.", 409)), { error: "موجودی کافی نیست.", status: 409 });
  const result = publicError(new Error("mongodb://secret:password@internal-host"));
  assert.equal(result.status, 500);
  assert.ok(!result.error.includes("secret"));
});
