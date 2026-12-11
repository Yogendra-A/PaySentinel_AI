const buckets = new Map<string, { started: number; count: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
export const MAX_BODY_BYTES = 32_000;

export function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export function checkAbuseLimit(request: Request): { allowed: boolean; remaining: number; retryAfter: number } {
  const key = clientKey(request);
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.started >= WINDOW_MS) { buckets.set(key, { started: now, count: 1 }); return { allowed: true, remaining: MAX_REQUESTS - 1, retryAfter: 0 }; }
  bucket.count += 1;
  return { allowed: bucket.count <= MAX_REQUESTS, remaining: Math.max(0, MAX_REQUESTS - bucket.count), retryAfter: Math.ceil((WINDOW_MS - (now - bucket.started)) / 1000) };
}

export function abuseHeaders(result: { remaining: number; retryAfter: number }): HeadersInit {
  return { "x-ratelimit-limit": String(MAX_REQUESTS), "x-ratelimit-remaining": String(result.remaining), ...(result.retryAfter ? { "retry-after": String(result.retryAfter) } : {}) };
}
