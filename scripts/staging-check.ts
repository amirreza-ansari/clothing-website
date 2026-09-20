import mongoose from "mongoose";
import { loadStagingEnvironment } from "./lib/staging";

async function main() {
  loadStagingEnvironment();
  const checks: Record<string, string> = {};
  checks.checkoutEnabled = process.env.CHECKOUT_ENABLED === "true" ? "configured" : "missing: enable checkout only on the isolated staging app";
  for (const name of ["MONGODB_URI", "ZARINPAL_MERCHANT_ID", "APP_BASE_URL", "TIPAX_USERNAME", "TIPAX_PASSWORD", "TIPAX_API_KEY", "TIPAX_ORIGIN_ADDRESS_ID", "TIPAX_PACKAGE_PROFILE", "CRON_SECRET"]) {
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
  // Authentication only. Never creates a shipment or displays the token.
  try {
    if (new URL(process.env.TIPAX_BASE_URL || "https://omtestapi.tipax.ir").hostname !== "omtestapi.tipax.ir") {
      checks.tipaxAuthentication = "not attempted: configured endpoint is not staging";
    } else {
      const { getTipaxToken } = await import("../src/lib/services/tipax");
      await getTipaxToken(); checks.tipaxAuthentication = "passed";
    }
  } catch (error) {
    const { TipaxApiError } = await import("../src/lib/services/tipax");
    checks.tipaxAuthentication = error instanceof TipaxApiError ? `failed: HTTP ${error.status}` : "failed: staging token could not be obtained";
  }
  try { const { getTipaxParcelConfig } = await import("../src/lib/services/tipax"); getTipaxParcelConfig(); checks.tipaxParcel = "configured"; }
  catch { checks.tipaxParcel = "missing or invalid origin/parcel configuration"; }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), checks, livePaymentAndShipment: "not verified by this read-only check" }, null, 2));
  if (Object.values(checks).some(value => /missing|failed|BLOCKED|not attempted/.test(value))) process.exitCode = 1;
}
void main().catch(() => { console.error("Staging preflight failed; no credentials were printed."); process.exitCode = 1; });
