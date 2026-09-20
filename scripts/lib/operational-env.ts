import { loadEnvConfig } from "@next/env";
import { config } from "dotenv";
/** Maintenance commands never implicitly inherit .env.local. */
export function loadOperationalEnvironment(): "development" | "staging" | "production" {
  const args = process.argv.slice(2);
  const targets = args.filter(arg => arg.startsWith("--env="));
  const files = args.filter(arg => arg.startsWith("--env-file="));
  const target = targets[0]?.slice(6);
  if (targets.length !== 1 || !["development", "staging", "production"].includes(target || "") || files.length > 1) {
    throw new Error("Select --env=development|staging|production and optionally --env-file=/absolute/path.");
  }
  process.argv = process.argv.filter(arg => !arg.startsWith("--env=") && !arg.startsWith("--env-file="));
  if (files.length) {
    const result = config({ path: files[0].slice(11), override: true, quiet: true });
    if (result.error) throw new Error("Cannot read the explicitly selected environment file.");
  } else if (target === "development") {
    loadEnvConfig(process.cwd(), true);
  }
  if (target !== "development" && process.env.DEPLOYMENT_ENV !== target) {
    throw new Error("DEPLOYMENT_ENV must match --env. No local environment files are loaded implicitly.");
  }
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required for the selected environment.");
  return target as "development" | "staging" | "production";
}
