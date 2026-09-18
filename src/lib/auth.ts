import "server-only";

import {
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User";
import type { AuthUser, UserAddress } from "@/types/user";

export const USER_SESSION_COOKIE = "lamerd_user_session";

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const PASSWORD_KEY_LENGTH = 64;
const LOCAL_DEVELOPMENT_SECRET = "lamerd-laptop-local-development-secret";

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is not configured.");
  }

  return secret || LOCAL_DEVELOPMENT_SECRET;
}

function sign(value: string): string {
  return createHmac("sha256", getAuthSecret()).update(value).digest("base64url");
}

function safeEqual(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

function derivePasswordKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, PASSWORD_KEY_LENGTH, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await derivePasswordKey(password, salt);

  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [salt, storedKey] = storedHash.split(":");

  if (!salt || !storedKey) return false;

  const derivedKey = await derivePasswordKey(password, salt);
  const expectedKey = Buffer.from(storedKey, "hex");

  return safeEqual(derivedKey.toString("hex"), expectedKey.toString("hex"));
}

export async function createUserSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const payload = `${userId}.${token}`;
  const cookieStore = await cookies();

  cookieStore.set(USER_SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(USER_SESSION_COOKIE)?.value;

  if (!value) return null;

  const [userId, token, signature] = value.split(".");

  if (!userId || !token || !signature) return null;

  const expectedSignature = sign(`${userId}.${token}`);

  if (!safeEqual(signature, expectedSignature)) return null;
  await connectDB();
  const activeUser = await UserModel.exists({ _id: userId, isBlocked: { $ne: true } });
  return activeUser ? userId : null;
}

export async function destroyUserSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(USER_SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const userId = await getSessionUserId();

  if (!userId) return null;

  try {
    await connectDB();

    const user = await UserModel.findById(userId)
      .select("name mobileNumber favoriteProductIds addresses")
      .lean();

    if (!user) return null;

    return {
      _id: String(user._id),
      name: String(user.name),
      mobileNumber: String(user.mobileNumber),
      favoriteCount: Array.isArray(user.favoriteProductIds)
        ? user.favoriteProductIds.length
        : 0,
      addresses: Array.isArray(user.addresses)
        ? user.addresses.map((address): UserAddress => ({
            _id: String(address._id),
            postalCode: String(address.postalCode),
            address: String(address.address),
            city: String(address.city),
            receiverName: String(address.receiverName),
            receiverPhone: String(address.receiverPhone),
          }))
        : [],
    };
  } catch {
    return null;
  }
}
