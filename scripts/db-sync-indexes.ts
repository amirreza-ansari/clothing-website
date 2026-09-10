import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { syncAllIndexes } from "./lib/sync-indexes";

/** connectDB disables autoIndex, so run this after any schema/index change. */
async function main() {
  loadEnvConfig(process.cwd(), true);
  try {
    await connectDB();
    await syncAllIndexes();
    console.log("Index sync completed.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Index sync failed.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void main();
