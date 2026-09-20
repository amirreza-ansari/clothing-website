import mongoose from "mongoose";
import { loadOperationalEnvironment } from "./lib/operational-env";
import { productionConfigErrors, isCheckoutEnabled, hasPaymentMerchant } from "../src/lib/production-config";
import { allModels } from "./lib/sync-indexes";
async function main() {
  const target = loadOperationalEnvironment();
  if (target === "development") throw new Error("Select staging or production.");
  const errors = productionConfigErrors();
  console.log(JSON.stringify({ environment: target, checkoutEnabled: isCheckoutEnabled(), paymentConfigured: hasPaymentMerchant(), configurationErrors: errors }));
  if (errors.length) { process.exitCode = 1; return; }
  // A separate connection with no model writes or index creation.
  const client = new mongoose.mongo.MongoClient(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 });
  try {
    await client.connect();
    await client.db().command({ ping: 1 }, { timeoutMS: 5000 });
    const hello = await client.db("admin").command({ hello: 1 }, { timeoutMS: 5000 });
    const transactions = Boolean(hello.setName || hello.msg === "isdbgrid");
    console.log(JSON.stringify({ databasePing: true, transactionCapable: transactions }));
    if (!transactions) process.exitCode = 1;
    for (const model of allModels) {
      let existing: mongoose.mongo.IndexDescriptionInfo[] = [];
      try { existing = await client.db().collection(model.collection.name).listIndexes().toArray(); }
      catch (error) { if (!(error instanceof mongoose.mongo.MongoServerError) || error.code !== 26) throw error; }
      const missing = model.schema.indexes().filter(([keys, options]) => !existing.some(index =>
        JSON.stringify(index.key) === JSON.stringify(keys) && Boolean(index.unique) === Boolean(options.unique) &&
        index.expireAfterSeconds === options.expireAfterSeconds &&
        JSON.stringify(index.partialFilterExpression) === JSON.stringify(options.partialFilterExpression) &&
        Boolean(index.sparse) === Boolean(options.sparse),
      ));
      if (missing.length) { console.log(`${model.modelName}: ${missing.length} missing or incompatible indexes`); process.exitCode = 1; }
    }
  } finally { await client.close(); }
  console.log("Read-only checks finished. Provider acceptance, backup restore, and upload persistence require the release runbook.");
}
void main().catch(() => { console.error("Production preflight failed; check the explicit target, configuration, and database access. No credentials printed."); process.exitCode = 1; });
