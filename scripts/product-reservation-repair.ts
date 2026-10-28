import mongoose, { Types } from "mongoose";
import { loadOperationalEnvironment } from "./lib/operational-env";
import { connectDB } from "../src/lib/db";
import { clearOrphanedProductReservation } from "../src/lib/admin-inventory";
import { ProductModel } from "../src/models/Product";
import { OrderModel } from "../src/models/Order";

async function main() {
  try {
    const environment = loadOperationalEnvironment();
    const productId = process.argv.find((arg) => arg.startsWith("--product="))?.slice(10);
    if (!productId || !Types.ObjectId.isValid(productId)) throw new Error("Select one product with --product=<id>.");
    await connectDB();
    const product = await ProductModel.findById(productId).select("name stock reservedStock").lean();
    if (!product) throw new Error("Product not found.");
    const owner = await OrderModel.exists({ "items.productId": String(product._id), reservationStatus: { $in: ["held", "manual"] } });
    console.log(JSON.stringify({ environment, productId: String(product._id), name: product.name,
      stock: product.stock, reservedStock: product.reservedStock ?? 0, hasReservationOwner: Boolean(owner) }));
    if (process.argv.includes("--apply")) {
      // Recheck inside a transaction; the preview alone cannot authorize a reset.
      console.log(JSON.stringify(await clearOrphanedProductReservation(productId)));
    } else {
      console.log("Read-only preview. Add --apply to clear this product's orphaned reservation counter.");
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Product reservation repair failed.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void main();
