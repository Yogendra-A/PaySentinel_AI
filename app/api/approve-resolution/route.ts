import { NextResponse } from "next/server";
import { guardRequest, errorResponse } from "../../../lib/api";
import { approvalRequestSchema } from "../../../lib/schemas/investigation";

export async function POST(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  try {
    const parsed = approvalRequestSchema.parse(await request.json());
    if (parsed.investigation.scenarioId !== parsed.scenarioId || parsed.investigation.safety.humanApprovalRequired !== true) throw new Error("Human approval is required for this simulated action");
    const action = parsed.investigation.recommendedActions.find((candidate) => candidate.id === parsed.actionId);
    if (!action || !action.simulated) throw new Error("Unsupported or unauthorized action");
    return NextResponse.json({ status: "simulated_approved", scenarioId: parsed.scenarioId, actionId: action.id, message: "No financial transaction was performed." });
  } catch (error) { return errorResponse(error); }
}
