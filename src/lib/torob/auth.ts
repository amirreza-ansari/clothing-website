import "server-only";
import { importSPKI, jwtVerify } from "jose";
import { AppError } from "@/lib/errors";

// Published by Torob: https://github.com/torob/Torob-Sync/blob/main/torob_api_token_guide.md
const publicKey = importSPKI(`-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=
-----END PUBLIC KEY-----`, "EdDSA");

/** Key injection is for isolated tests; the HTTP route always uses Torob's key. */
export async function authenticateTorob(request: Request, origin: string, key = publicKey) {
  try {
    const token = request.headers.get("X-Torob-Token");
    const versions = [request.headers.get("X-Torob-Token-Version"), request.headers.get("C-Torob-Token-Version")]
      .filter(value => value !== null);
    if (!token || token.length > 8192 || !versions.length || versions.some(value => value !== "1")) throw new Error();
    const { payload, protectedHeader } = await jwtVerify(token, await key, {
      algorithms: ["EdDSA"], audience: new URL(origin).host, requiredClaims: ["aud", "exp", "nbf"],
    });
    // Torob issues v: "1" in real tokens; its guide also documents numeric v: 1.
    const version = protectedHeader.v;
    if (payload.aud !== new URL(origin).host || (version !== undefined && version !== 1 && version !== "1")) throw new Error();
  } catch {
    throw new AppError("توکن احراز هویت ترب ارسال نشده یا معتبر نیست.", 401);
  }
}
