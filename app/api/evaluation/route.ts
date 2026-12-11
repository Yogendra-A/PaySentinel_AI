import { NextResponse } from "next/server";
import benchmark from "../../../lib/evaluation/benchmark-results.json";
import { guardRequest } from "../../../lib/api";

export async function GET(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  return NextResponse.json(benchmark, { headers: { "cache-control": "public, max-age=300, stale-while-revalidate=3600" } });
}
