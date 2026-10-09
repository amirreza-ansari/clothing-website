import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import mongoose from "mongoose";

export async function localMongo() {
  const socket = createServer();
  await new Promise<void>((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = (socket.address() as { port: number }).port;
  await new Promise<void>((resolve) => socket.close(() => resolve()));
  const directory = await mkdtemp(join(tmpdir(), "lapiran-otp-"));
  const process = spawn("mongod", ["--dbpath", directory, "--port", String(port), "--bind_ip", "127.0.0.1", "--logpath", join(directory, "mongo.log")], { stdio: "ignore" });
  const uri = `mongodb://127.0.0.1:${port}/otp_test`;
  const stop = async () => {
    if (process.exitCode === null) { const stopped = new Promise((resolve) => process.once("exit", resolve)); process.kill("SIGTERM"); await stopped; }
    await rm(directory, { recursive: true, force: true });
  };
  for (let index = 0; index < 60; index++) {
    const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 200 });
    try { await client.connect(); return { uri, stop }; }
    catch { await new Promise((resolve) => setTimeout(resolve, 100)); }
    finally { await client.close(); }
  }
  await stop();
  throw new Error("Isolated MongoDB did not start");
}
