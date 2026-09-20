import { loadOperationalEnvironment } from "./lib/operational-env";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { BrandModel } from "../src/models/Brand";
import { ProductModel } from "../src/models/Product";
import { migrateLegacyBrands } from "../src/lib/brands";
async function main() {
  try {
    loadOperationalEnvironment();
    await connectDB();
    if (!process.argv.includes("--apply")) {
      console.log(JSON.stringify({ existingBrands: await BrandModel.countDocuments(), legacyBrands: (await ProductModel.distinct("brand")).length, apply: false }));
      return;
    }
    await migrateLegacyBrands();
    console.log("Legacy brands imported; existing brand settings preserved.");
  } catch {
    console.error("Brand migration failed. Check database configuration and connectivity.");
    process.exitCode = 1;
  } finally { await mongoose.disconnect(); }
}
void main();
