import { NextRequest, NextResponse } from "next/server";
import { getChatConfig } from "@/lib/chat/config";
import { CHAT_COOKIE, newSession, readSession, acquireChatGuard, releaseChatGuard } from "@/lib/chat/guards";
import { CHAT_BODY_BYTES, parseChatRequest } from "@/lib/chat/contracts";
import { readBoundedJson } from "@/lib/chat/provider";
import { ChatFailure } from "@/lib/chat/budget";
import { answerChat, chatFallback } from "@/lib/chat/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;
const headers = { "Cache-Control": "no-store, private" };

export async function GET(request: NextRequest) {
  const config = getChatConfig();
  const response = NextResponse.json({ enabled: Boolean(config) }, { headers });
  if (config && !readSession(request.cookies.get(CHAT_COOKIE)?.value, config.secret)) {
    response.cookies.set(CHAT_COOKIE, newSession(config.secret), {
      httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "strict", path: "/api/chat", maxAge: 86400,
    });
  }
  return response;
}

export async function POST(request: NextRequest) {
  const config = getChatConfig();
  if (!config) return NextResponse.json(chatFallback(), { status: 503, headers });
  const origin = request.headers.get("origin");
  const expected = process.env.APP_BASE_URL ? new URL(process.env.APP_BASE_URL).origin : request.nextUrl.origin;
  if (origin !== expected || !request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json(chatFallback(), { status: 403, headers });
  }
  const session = readSession(request.cookies.get(CHAT_COOKIE)?.value, config.secret);
  if (!session) return NextResponse.json(chatFallback(), { status: 403, headers });
  let input;
  try { input = parseChatRequest(await readBoundedJson(request.body, CHAT_BODY_BYTES)); }
  catch { return NextResponse.json(chatFallback(), { status: 400, headers }); }
  let guard: string | undefined;
  try {
    guard = await acquireChatGuard(session, input.requestId, request.headers, config);
    return NextResponse.json(await answerChat(input, config), { headers });
  } catch (error) {
    const status = error instanceof ChatFailure ? error.status : "unavailable";
    return NextResponse.json(chatFallback(status), { status: status === "limited" ? 429 : 503,
      headers: { ...headers, ...(status === "limited" ? { "Retry-After": "60" } : {}) } });
  } finally {
    if (guard) await releaseChatGuard(guard, input.requestId).catch(() => {});
  }
}
