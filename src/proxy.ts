import { NextResponse, type NextRequest } from "next/server";

const CANONICAL_HOST = "lapiran.com";

export function proxy(request: NextRequest) {
  if (process.env.DEPLOYMENT_ENV !== "production") return NextResponse.next();
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  const protocol = (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")).split(",")[0].trim().toLowerCase();
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "[::1]";

  if (!isLocal && (host === `www.${CANONICAL_HOST}` || host === CANONICAL_HOST && protocol !== "https")) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.hostname = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
