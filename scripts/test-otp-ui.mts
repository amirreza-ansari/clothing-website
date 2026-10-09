/** Isolated OTP browser test: local MongoDB + fake Kavenegar + a separate Next server. */
import { spawn, type ChildProcess } from "node:child_process";
import { createServer as httpServer } from "node:http";
import { createServer } from "node:net";
import { readFile, writeFile } from "node:fs/promises";
import { localMongo } from "../tests/helpers/local-mongo";

const mongo = await localMongo();
const originalIncludes = new Set<string>(JSON.parse(await readFile("tsconfig.json", "utf8")).include);
let next: ChildProcess | undefined;
const messages: Record<string, string>[] = [];
let failure = 0;
const provider = httpServer(async (request, response) => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  const body = Buffer.concat(chunks).toString();
  response.setHeader("content-type", "application/json");
  if (request.url === "/control") {
    if (request.method === "DELETE") { messages.length = 0; failure = 0; }
    if (request.method === "POST") failure = Number(JSON.parse(body).status ?? 0);
    response.end(JSON.stringify({ messages })); return;
  }
  if (request.url === "/v1/test-key/verify/lookup.json" && request.method === "POST") {
    if (failure) { response.end(JSON.stringify({ return: { status: failure }, entries: null })); return; }
    messages.push(Object.fromEntries(new URLSearchParams(body)));
    response.end(JSON.stringify({ return: { status: 200 }, entries: [{ messageid: messages.length, status: 1 }] })); return;
  }
  response.statusCode = 404; response.end("{}");
});
await new Promise<void>((resolve) => provider.listen(0, "127.0.0.1", resolve));
const providerUrl = `http://127.0.0.1:${(provider.address() as { port: number }).port}`;
const socket = createServer();
await new Promise<void>((resolve) => socket.listen(0, "127.0.0.1", resolve));
const port = (socket.address() as { port: number }).port;
await new Promise<void>((resolve) => socket.close(() => resolve()));
const origin = `http://127.0.0.1:${port}`;
let log = "";
const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production", NEXT_TEST_DIST_DIR: ".next-otp-build", MONGODB_URI: mongo.uri, AUTH_SECRET: "isolated-otp-browser-test-secret-123456", AUTH_TRUSTED_IP_HEADER: "", KAVENEGAR_API_KEY: "test-key", KAVENEGAR_BASE_URL: `${providerUrl}/v1`, KAVENEGAR_OTP_TEMPLATE: "otp-test", APP_BASE_URL: "https://otp-test.example", DEPLOYMENT_ENV: "staging", CHAT_ENABLED: "false", BLOG_AI_ENABLED: "false" };
try {
  console.log("Building the isolated OTP test application...");
  const build = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], { env, stdio: "inherit" });
  const built = await new Promise<number>((resolve) => build.on("exit", (code) => resolve(code ?? 1)));
  if (built) throw new Error("OTP test production build failed");
  next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  next.stdout?.on("data", (data) => { log = (log + data).slice(-15000); });
  next.stderr?.on("data", (data) => { log = (log + data).slice(-15000); });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try { const result = await fetch(`${origin}/api/health/live`, { signal: AbortSignal.timeout(1000) }); if (result.ok) { ready = true; break; } } catch {}
    if (next.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!ready) throw new Error(`OTP test server did not start. ${log}`);
  const runner = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "tests/ui/otp.spec.ts", "--workers=1", "--reporter=line"], {
    env: { ...process.env, PLAYWRIGHT_BASE_URL: origin, OTP_UI_TEST_MONGODB_URI: mongo.uri, OTP_UI_TEST_PROVIDER_URL: providerUrl }, stdio: "inherit",
  });
  process.exitCode = await new Promise<number>((resolve) => runner.on("exit", (code) => resolve(code ?? 1)));
  if (process.exitCode) console.error(log);
} finally {
  if (next && next.exitCode === null) { const stopped = new Promise((resolve) => next!.once("exit", resolve)); next.kill("SIGTERM"); await stopped; }
  await new Promise<void>((resolve) => provider.close(() => resolve()));
  await mongo.stop();
  // Next adds the alternate build directory to tsconfig during the test build.
  // Remove only our generated entries, preserving any concurrent project edits.
  const config = JSON.parse(await readFile("tsconfig.json", "utf8"));
  const includes = config.include.filter((path: string) => !path.startsWith(".next-otp-build/") || originalIncludes.has(path));
  if (includes.length !== config.include.length) {
    config.include = includes;
    await writeFile("tsconfig.json", `${JSON.stringify(config, null, 2)}\n`);
  }
}
