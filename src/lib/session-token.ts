import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
export function authSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return secret || "lamerd-local-development-only-secret";
}
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
function sign(payload: string, purpose: string, secret: string) {
  return createHmac("sha256", secret).update(`${purpose}:${payload}`).digest("base64url");
}
export function issueSession(subject: string, purpose: string, ttl: number, secret = authSecret(), now = Date.now()) {
  const issued = Math.floor(now / 1000);
  const payload = Buffer.from(JSON.stringify({ v: 1, sub: subject, iat: issued, exp: issued + ttl, nonce: randomBytes(24).toString("base64url") })).toString("base64url");
  return `${payload}.${sign(payload, purpose, secret)}`;
}
export function verifySession(token: string | undefined, purpose: string, ttl: number, secret = authSecret(), now = Date.now()): string | null {
  if (!token || token.length > 1024) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined || !safeEqual(signature, sign(payload, purpose, secret))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    const seconds = Math.floor(now / 1000);
    if (data.v !== 1 || typeof data.sub !== "string" || !data.sub || typeof data.nonce !== "string" ||
      !Number.isSafeInteger(data.exp) || !Number.isSafeInteger(data.iat) || data.iat > seconds ||
      data.exp <= seconds || data.exp <= data.iat || data.exp - data.iat > ttl) return null;
    return data.sub;
  } catch { return null; }
}
