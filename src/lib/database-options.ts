/** One bounded, reusable pool per Node process; no secrets in validation errors. */
export function databaseOptions(env: Record<string, string | undefined> = process.env) {
  const value = env.MONGODB_MAX_POOL_SIZE?.trim() || "20";
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 100)
    throw new Error("MONGODB_MAX_POOL_SIZE: must be an integer from 1 to 100");
  return {
    maxPoolSize: Number(value),
    minPoolSize: 0,
    maxIdleTimeMS: 60_000,
    waitQueueTimeoutMS: 10_000,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    autoCreate: false,
    autoIndex: false,
  };
}
