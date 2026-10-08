import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../src/proxy";

test("canonical redirects preserve the complete URL and leave local/staging hosts alone", () => {
  const previous = process.env.DEPLOYMENT_ENV;
  try {
    process.env.DEPLOYMENT_ENV = "production";
    const path = "/product/surface%2Bpen?utm_source=test";
    for (const [host, protocol] of [["lapiran.com", "http"], ["www.lapiran.com", "http"], ["www.lapiran.com", "https"]]) {
      const response = proxy(new NextRequest(`http://localhost:3000${path}`, { headers: { "x-forwarded-host": host, "x-forwarded-proto": protocol } }));
      assert.equal(response.status, 308);
      assert.equal(response.headers.get("location"), `https://lapiran.com${path}`);
    }
    for (const host of ["lapiran.com", "localhost:3000", "127.0.0.1:3000", "preview.example.com"]) {
      assert.equal(proxy(new NextRequest("http://localhost:3000/", { headers: { host, "x-forwarded-proto": "https" } })).headers.get("location"), null);
    }
    process.env.DEPLOYMENT_ENV = "staging";
    assert.equal(proxy(new NextRequest("http://www.lapiran.com/")).headers.get("location"), null);
  } finally { if (previous === undefined) delete process.env.DEPLOYMENT_ENV; else process.env.DEPLOYMENT_ENV = previous; }
});
