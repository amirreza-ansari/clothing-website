import { readinessResponse } from "@/lib/readiness";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() { return readinessResponse(); }
