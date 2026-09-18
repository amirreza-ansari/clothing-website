import "server-only";
import { NextResponse } from "next/server";
import { publicError } from "@/lib/errors";

export function apiError(error: unknown, context: string) {
  const result = publicError(error);
  if (result.status >= 500) console.error(`${context} failed`, error);
  return NextResponse.json({ error: result.error }, { status: result.status });
}
