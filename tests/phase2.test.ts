import { describe, expect, it, vi } from "vitest";
import { runtimeCases } from "../lib/data/runtimeCases";
import { getOrder, getPayment, getRefunds, getSettlement, getWebhooks } from "../lib/evidence/tools";
import { runInvestigation } from "../lib/investigation/orchestrator";
import { validateInvestigation } from "../lib/safety/validate";
import { geminiAnalysisSchema, investigationResultSchema } from "../lib/schemas/investigation";
import { POST as approveResolution } from "../app/api/approve-resolution/route";
import { GET as report } from "../app/api/report/route";

const validAi = {
  findings: [], timeline: [],
  rootCause: { category: "no_anomaly", summary: "No inconsistency detected.", confidence: 0.99, evidenceIds: [], facts: [], uncertainties: [] },
  recommendedActions: [{ id: "action_request_human_review", type: "request_human_review", label: "Request human review", rationale: "Keep a human in the loop.", evidenceIds: [], requiresApproval: true, simulated: true }],
};

describe("Phase 2 evidence and orchestration", () => {
  it("exposes only read-only evidence lookups", () => {
    const records = runtimeCases[0].records;
    expect(getPayment(records, "pay_cancelled_1")?.kind).toBe("payment");
    expect(getOrder(records, "ord_cancelled_1")?.kind).toBe("order");
    expect(getWebhooks(records, "pay_cancelled_1")).toHaveLength(1);
    expect(getRefunds(records, "pay_cancelled_1")).toHaveLength(0);
    expect(getSettlement(records, "pay_cancelled_1")?.kind).toBe("settlement");
  });

  it("returns accurate rules-only and fallback execution labels", async () => {
    expect((await runInvestigation("healthy-payment", "rules-only")).executionMode).toBe("rules-only");
    expect((await runInvestigation("healthy-payment", "deterministic-fallback")).executionMode).toBe("deterministic-fallback");
  });

  it("falls back when AI output is malformed", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }), { status: 200 })));
    expect((await runInvestigation("healthy-payment", "live-ai")).executionMode).toBe("deterministic-fallback");
    vi.unstubAllGlobals();
  });

  it("rejects fabricated evidence and mismatched facts", () => {
    const result = investigationResultSchema.parse({ scenarioId: "healthy-payment", executionMode: "live-ai", ...validAi, findings: [{ code: "fabricated", title: "Fabricated", severity: "high", summary: "Claim", evidenceIds: ["payment_fake"], exposurePaise: 1, confidence: 0.9, facts: [{ evidenceId: "pay_healthy_1", field: "amountPaise", value: 999 }] }], safety: { safe: true, humanApprovalRequired: true, uncertainty: [], violations: [] }, trace: [], generatedAt: new Date().toISOString() });
    expect(() => validateInvestigation(result, runtimeCases[6].records)).toThrow(/Unsupported evidence|does not match/);
  });

  it("rejects low-confidence outputs without uncertainty", () => {
    const result = investigationResultSchema.parse({ scenarioId: "healthy-payment", executionMode: "live-ai", ...validAi, rootCause: { ...validAi.rootCause, confidence: 0.3 }, safety: { safe: true, humanApprovalRequired: true, uncertainty: [], violations: [] }, trace: [], generatedAt: new Date().toISOString() });
    expect(() => validateInvestigation(result, runtimeCases[6].records)).toThrow(/uncertainty/);
  });

  it("falls back after an aborted request", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.INVESTIGATION_TIMEOUT_MS = "5";
    vi.stubGlobal("fetch", vi.fn((_url: string, options: { signal: AbortSignal }) => new Promise((_resolve, reject) => options.signal.addEventListener("abort", () => reject(new Error("aborted"))))));
    expect((await runInvestigation("ambiguous-review", "live-ai")).executionMode).toBe("deterministic-fallback");
    delete process.env.INVESTIGATION_TIMEOUT_MS;
    vi.unstubAllGlobals();
  });

  it("rejects unauthorized actions and reports actual results", async () => {
    const investigation = await runInvestigation("ambiguous-review", "rules-only");
    const response = await approveResolution(new Request("http://localhost/api/approve-resolution", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenarioId: "ambiguous-review", actionId: "action_fake", investigation }) }));
    expect(response.status).toBe(400);
    const reportResponse = await report(new Request("http://localhost/api/report?scenarioId=ambiguous-review&mode=rules-only"));
    expect(reportResponse.status).toBe(200);
    expect(await reportResponse.text()).toContain("ambiguous-review");
  });

  it("rejects non-canonical AI root-cause categories", () => {
    const analysis = { investigationSummary: "A detailed evidence summary with enough context.", alternativeHypotheses: [], rootCause: { category: "race_condition", summary: "Unsupported category", confidence: 0.8, evidenceIds: [], facts: [], uncertainties: [] }, recommendedActions: [] };
    expect(geminiAnalysisSchema.safeParse(analysis).success).toBe(false);
  });

  it("keeps deterministic findings and paise authoritative in hybrid mode", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ investigationSummary: "The model explains the evidence while rules retain the confirmed incident.", alternativeHypotheses: ["A delayed state transition is possible."], rootCause: { category: "no_anomaly", summary: "Model reasoning must not replace the confirmed rule result.", confidence: 0.8, evidenceIds: ["pay_cancelled_1", "ord_cancelled_1"], facts: [], uncertainties: [] }, recommendedActions: [] }) }] } }] }), { status: 200 })));
    const result = await runInvestigation("captured-cancelled-order", "live-ai");
    expect(result.executionMode).toBe("live-ai");
    expect(result.rootCause.category).toBe("captured_cancelled_order");
    expect(result.findings[0]?.code).toBe("captured_cancelled_order");
    expect(result.findings[0]?.exposurePaise).toBe(129900);
    vi.unstubAllGlobals();
  });
});
