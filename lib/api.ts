import { NextResponse } from "next/server";
import { abuseHeaders, checkAbuseLimit, MAX_BODY_BYTES } from "./security/abuse";

export function guardRequest(request: Request): NextResponse | null {
  const limit = checkAbuseLimit(request);
  if (!limit.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: abuseHeaders(limit) });
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return NextResponse.json({ error: "request_too_large" }, { status: 413, headers: abuseHeaders(limit) });
  return null;
}

export function errorResponse(error: unknown, status = 400) {
  return NextResponse.json({ error: error instanceof Error ? error.message : "invalid_request" }, { status });
}
