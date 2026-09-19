import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import { migrateLegacyBrands } from "../src/lib/brands";
async function main() {
  loadEnvConfig(process.cwd(), true);
  try {
    await migrateLegacyBrands();
    console.log("Legacy brands imported; existing brand settings preserved.");
  } catch {
    console.error("Brand migration failed. Check database configuration and connectivity.");
    process.exitCode = 1;
  } finally { await mongoose.disconnect(); }
}
void main();
