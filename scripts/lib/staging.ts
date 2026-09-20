import { existsSync } from "node:fs";
import { config } from "dotenv";

/** Staging variables are explicit and never overwrite the developer's env files. */
export function loadStagingEnvironment() {
  if (existsSync(".env.staging.local")) config({ path: ".env.staging.local", override: true, quiet: true });
  if (process.env.DEPLOYMENT_ENV !== "staging") throw new Error("Set DEPLOYMENT_ENV=staging in .env.staging.local or the exported staging environment. Development settings are never loaded implicitly.");
}
export function assertStagingWriteAccess() {
  if (process.env.DEPLOYMENT_ENV !== "staging" || process.env.CHECKOUT_ENABLED !== "true" || process.env.STAGING_VERIFICATION !== "true" || process.env.ZARINPAL_SANDBOX !== "true" ||
      new URL(process.env.TIPAX_BASE_URL || "https://omtestapi.tipax.ir").origin !== "https://omtestapi.tipax.ir") {
    throw new Error("Set STAGING_VERIFICATION=true, ZARINPAL_SANDBOX=true and the Tipax test endpoint in .env.staging.local. Use a dedicated staging database.");
  }
  const origin = new URL(process.env.APP_BASE_URL || "");
  if (origin.protocol !== "https:") throw new Error("APP_BASE_URL must be your HTTPS staging deployment.");
  return origin.origin;
}
