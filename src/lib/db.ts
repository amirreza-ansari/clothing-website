import "server-only";
import mongoose, { type Mongoose } from "mongoose";

type ConnectionCache = {
  connection: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

const globalForMongo = globalThis as typeof globalThis & {
  lamerdMongo?: ConnectionCache;
};
const cache = (globalForMongo.lamerdMongo ??= { connection: null, promise: null });

/** Lazy, Node-only connection shared by requests and development reloads. */
export async function connectDB(): Promise<Mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured.");
  if (cache.connection?.connection.readyState === 1) return cache.connection;
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
      autoCreate: false,
      autoIndex: false,
    });
  }
  const pending = cache.promise;
  try {
    cache.connection = await pending;
    return cache.connection;
  } catch {
    cache.connection = null;
    // Do not propagate driver errors: they can contain credentials or hostnames.
    throw new Error("MongoDB connection failed. Check configuration and network access.");
  } finally {
    if (cache.promise === pending) cache.promise = null;
  }
}
