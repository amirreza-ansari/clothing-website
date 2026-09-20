import { loadOperationalEnvironment } from "./lib/operational-env";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";

async function main() {
  try {
    loadOperationalEnvironment();
    const connection = await connectDB();
    await connection.connection.db!.command({ ping: 1 });
    console.log("MongoDB connection and ping succeeded.");
  } catch {
    console.error("MongoDB check failed. Set MONGODB_URI in .env.local and verify database access.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
void main();
