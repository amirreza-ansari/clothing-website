import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { authSecret, issueSession, verifySession } from "./session-token";
export const ADMIN_SESSION_COOKIE = "lamerd_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7;
function adminSigningKey() {
  return createHmac("sha256", authSecret()).update(process.env.ADMIN_PASSWORD || "").digest("hex");
}
export function createAdminToken() {
  return issueSession("admin", "admin", ADMIN_SESSION_MAX_AGE, adminSigningKey());
}
export async function isAdminRequest(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD) return process.env.NODE_ENV === "development";
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  return verifySession(token, "admin", ADMIN_SESSION_MAX_AGE, adminSigningKey()) === "admin";
}
