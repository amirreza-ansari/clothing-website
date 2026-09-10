import assert from "node:assert/strict";
import test from "node:test";
import { connectDB } from "../src/lib/db";

test("rejects a missing MongoDB URI without opening a connection", async () => {
  delete process.env.MONGODB_URI;
  await assert.rejects(() => connectDB(), /MONGODB_URI is not configured/);
});
