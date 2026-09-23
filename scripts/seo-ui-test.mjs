/** Builds and tests against disposable local MongoDB. Never loads production data. */
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import mongoose from "mongoose";

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
const folder = await mkdtemp(join(tmpdir(), "lapiran-seo-test-"));
const [mongoPort, appPort] = await Promise.all([freePort(), freePort()]);
const uri = `mongodb://127.0.0.1:${mongoPort}/lapiran_seo_ui_test`;
const env = {
  ...process.env, MONGODB_URI: uri, APP_BASE_URL: "https://lapiran.com", DEPLOYMENT_ENV: "production",
  AUTH_SECRET: "seo-test-only-secret-of-at-least-32-characters", ADMIN_PASSWORD: "seo-test-password-only",
  CHAT_ENABLED: "false", BLOG_AI_ENABLED: "false", NEXT_TEST_DIST_DIR: ".next-seo",
  SEO_UI_TEST_MONGODB_URI: uri, SEO_UI_ADMIN_PASSWORD: "seo-test-password-only", PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${appPort}`,
};
const children = [];
function launch(command, args, options = {}) {
  const child = spawn(command, args, { env, stdio: "inherit", ...options });
  children.push(child);
  return child;
}
async function run(command, args) {
  const child = launch(command, args);
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", code => code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`)));
  });
}
async function waitForServer(child, url) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error("Test server exited before becoming ready");
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error("Test server readiness timed out");
}
async function cleanup() {
  await Promise.all(children.filter(child => child.exitCode === null).map(child => new Promise(resolve => {
    child.once("exit", resolve);
    child.kill("SIGTERM");
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 5000);
    timer.unref();
  })));
  await rm(folder, { recursive: true, force: true });
}
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => { void cleanup().then(() => process.exit(1)); });
try {
  if (!process.argv.includes("--skip-build")) await run(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"]);
  launch("mongod", ["--dbpath", folder, "--port", String(mongoPort), "--bind_ip", "127.0.0.1", "--logpath", join(folder, "mongo.log")]);
  const connection = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 15000 }).asPromise();
  await connection.close();
  const server = launch(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(appPort)]);
  await waitForServer(server, `${env.PLAYWRIGHT_BASE_URL}/api/health/live`);
  await run(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "tests/ui/seo.spec.ts", "--workers=1", "--reporter=line"]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { await cleanup(); }
