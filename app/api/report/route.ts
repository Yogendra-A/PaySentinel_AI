import { NextResponse } from "next/server";
import { guardRequest, errorResponse } from "../../../lib/api";
import { scenarioIdSchema, executionModeSchema } from "../../../lib/schemas/investigation";
import { runInvestigation } from "../../../lib/investigation/orchestrator";

export async function GET(request: Request) {
  const blocked = guardRequest(request); if (blocked) return blocked;
  try {
    const url = new URL(request.url); const scenarioId = scenarioIdSchema.parse(url.searchParams.get("scenarioId")); const mode = executionModeSchema.parse(url.searchParams.get("mode") || "rules-only");
    const result = await runInvestigation(scenarioId, mode);
    const html = `<html><body><h1>PaySentinel AI investigation report</h1><p>Scenario: ${result.scenarioId}</p><p>Execution mode: ${result.executionMode}</p><pre>${escapeHtml(JSON.stringify(result, null, 2))}</pre></body></html>`;
    return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "content-disposition": `attachment; filename="${scenarioId}-investigation.html"` } });
  } catch (error) { return errorResponse(error); }
}

function escapeHtml(value: string) { return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"); }
