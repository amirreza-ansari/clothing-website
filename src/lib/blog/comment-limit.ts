import "server-only";
import { createHmac } from "node:crypto";
import { BlogGuardModel } from "@/models/Blog";
/** Five submissions per ten-minute window, shared across application instances. */
export async function consumeCommentLimit(address: string, now = Date.now()) {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.ADMIN_PASSWORD;
  if (!secret && process.env.NODE_ENV === "production")
    throw new Error("Comment secret unavailable");
  const bucket = Math.floor(now / 600000);
  const key = createHmac("sha256", secret || "local-blog-comments")
    .update(`${address}:${bucket}`)
    .digest("hex");
  try {
    await BlogGuardModel.updateOne(
      { _id: key },
      {
        $setOnInsert: { count: 0, expiresAt: new Date((bucket + 2) * 600000) },
      },
      { upsert: true },
    );
  } catch (error) {
    // A concurrent request may have initialized the same fixed window.
    if (
      !error ||
      typeof error !== "object" ||
      !("code" in error) ||
      error.code !== 11000
    )
      throw error;
  }
  return Boolean(
    await BlogGuardModel.findOneAndUpdate(
      { _id: key, count: { $lt: 5 } },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    ),
  );
}
