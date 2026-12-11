import { NextResponse } from "next/server";
import { guardRequest, errorResponse } from "../../../lib/api";
import { investigateRequestSchema } from "../../../lib/schemas/investigation";
import { runInvestigation } from "../../../lib/investigation/orchestrator";

export async function POST(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  try { const parsed = investigateRequestSchema.parse(await request.json()); return NextResponse.json(await runInvestigation(parsed.scenarioId, parsed.mode)); } catch (error) { return errorResponse(error); }
}
