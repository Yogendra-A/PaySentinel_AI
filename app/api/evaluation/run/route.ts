import { NextResponse } from "next/server";
import { guardRequest } from "../../../../lib/api";
import { evaluateCorpus } from "../../../../lib/evaluation/benchmark";

export async function POST(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "benchmark_run_disabled" }, { status: 404 });
  return NextResponse.json(await evaluateCorpus(), { headers: { "cache-control": "no-store" } });
}
