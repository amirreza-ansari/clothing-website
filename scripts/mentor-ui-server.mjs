// Dedicated server for destructive browser tests. All configured external-service
// credentials are blanked before Next reads .env files; only a local _test DB is used.
import { readFileSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import dotenv from "dotenv";
const env = { ...process.env };
for (const file of [".env", ".env.local", ".env.development", ".env.development.local", ".env.production", ".env.production.local"]) {
  if (existsSync(file)) for (const key of Object.keys(dotenv.parse(readFileSync(file)))) env[key] = "";
}
Object.assign(env, {
  MONGODB_URI: "mongodb://127.0.0.1:27139/lapiran_mentor_test",
  AUTH_SECRET: "isolated-mentor-ui-session-secret",
  ADMIN_PASSWORD: "local-mentor-test",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3165",
  APP_BASE_URL: "https://mentor.example.invalid",
  DEPLOYMENT_ENV: "test",
  NEXT_TEST_DIST_DIR: ".next-mentor",
});
const production = process.argv.includes("--production");
const build = process.argv.includes("--build");
const args = build ? ["build", "--webpack"] : [production ? "start" : "dev", ...production ? [] : ["--webpack"], "--hostname", "localhost", "--port", "3165"];
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...args], { env, stdio: "inherit" });
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
