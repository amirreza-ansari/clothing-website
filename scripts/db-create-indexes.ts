import mongoose from "mongoose";
import { loadOperationalEnvironment } from "./lib/operational-env";
import { connectDB } from "../src/lib/db";
import { allModels } from "./lib/sync-indexes";
async function main() {
  loadOperationalEnvironment();
  await connectDB();
  for (const model of allModels) {
    await model.createIndexes();
    console.log(`${model.modelName}: indexes created without dropping existing indexes`);
  }
}
void main().catch(() => {
  console.error("Index creation failed. Check connectivity, duplicate data, and conflicting index definitions. No indexes were dropped.");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
