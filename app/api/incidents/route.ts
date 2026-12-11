import { NextResponse } from "next/server";
import { runtimeCases } from "../../../lib/data/runtimeCases";
import { guardRequest } from "../../../lib/api";

export async function GET(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  return NextResponse.json({ incidents: runtimeCases.map(({ caseId, records }) => ({ scenarioId: caseId, exposurePaise: records.payments.reduce((sum, payment) => sum + payment.amountPaise, 0), status: "new" })) });
}
