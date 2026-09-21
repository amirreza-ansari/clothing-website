import mongoose from "mongoose";
import { loadStagingEnvironment } from "./lib/staging";

async function main() {
  loadStagingEnvironment();
  const checks: Record<string, string> = {};
  checks.checkoutEnabled = process.env.CHECKOUT_ENABLED === "true" ? "configured" : "missing: enable checkout only on the isolated staging app";
  for (const name of ["MONGODB_URI", "ZARINPAL_MERCHANT_ID", "APP_BASE_URL", "CRON_SECRET"]) {
    const value = process.env[name];
    checks[name] = !value || /your-|USERNAME|choose-a-/.test(value) ? "missing or placeholder" : "configured";
  }
  try {
    const { connectDB } = await import("../src/lib/db");
    const db = await connectDB();
    await db.connection.db!.command({ ping: 1 });
    const hello = await db.connection.db!.admin().command({ hello: 1 });
    checks.mongodbPing = "passed";
    checks.mongodbTransactions = hello.setName || hello.msg === "isdbgrid" ? "topology supports transactions" : "BLOCKED: standalone MongoDB; replica set required";
  } catch { checks.mongodbPing = "failed"; }
  finally { await mongoose.disconnect(); }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), checks, livePayment: "not verified by this read-only check" }, null, 2));
  if (Object.values(checks).some(value => /missing|failed|BLOCKED|not attempted/.test(value))) process.exitCode = 1;
}
void main().catch(() => { console.error("Staging preflight failed; no credentials were printed."); process.exitCode = 1; });
