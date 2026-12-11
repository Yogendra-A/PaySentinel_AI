import { runtimeCases } from "../data/runtimeCases";
import { getOrder, getPayment, getRefunds, getSettlement, getWebhooks } from "../evidence/tools";
import { investigateWithGemini } from "../ai/gemini";
import { detectIncidents, type Finding } from "../rules/detect";
import { investigationResultSchema, type ExecutionMode, type GeminiAnalysis, type InvestigationResult, type ScenarioId } from "../schemas/investigation";
import { validateInvestigation } from "../safety/validate";


function runtimeCase(scenarioId: ScenarioId) {
  const found = runtimeCases.find((candidate) => candidate.caseId === scenarioId);
  if (!found) throw new Error("Unknown scenario");
  return found;
}

function actionsFor(findings: Finding[], evidenceIds: string[]) {
  if (!findings.length) return [{ id: "action_request_human_review", type: "request_human_review" as const, label: "Request human review", rationale: "No safe automated conclusion is supported by the available evidence.", evidenceIds, requiresApproval: true as const, simulated: true as const }];
  return findings.map((finding) => ({ id: `action_${finding.code}`, type: finding.code === "ambiguous_evidence" ? "request_human_review" as const : finding.code.includes("settlement") ? "review_settlement" as const : finding.code.includes("refund") ? "review_refund" as const : finding.code.includes("order") ? "review_order" as const : "review_payment" as const, label: finding.code === "ambiguous_evidence" ? "Request human review" : "Review before resolution", rationale: "Evidence supports review only; no financial mutation is authorized.", evidenceIds: finding.evidenceIds, requiresApproval: true as const, simulated: true as const }));
}

function rulesResult(scenarioId: ScenarioId, executionMode: "rules-only" | "deterministic-fallback"): InvestigationResult {
  const { records } = runtimeCase(scenarioId);
  const detected = detectIncidents(scenarioId, records);
  const evidenceIds = records.payments.map((payment) => payment.id);
  const evidenceTrace = records.payments.flatMap((payment, index) => {
    const order = records.orders.find((candidate) => candidate.id === payment.orderId);
    const ids = [getPayment(records, payment.id), order ? getOrder(records, order.id) : null, ...getWebhooks(records, payment.id), ...getRefunds(records, payment.id), getSettlement(records, payment.id)].filter((value): value is NonNullable<typeof value> => Boolean(value)).map((value) => value.id);
    return [{ step: index + 2, tool: "read_only_evidence", input: { paymentId: payment.id }, outcome: "completed" as const, evidenceIds: ids }];
  });
  const findings = detected.findings.map((finding) => ({ code: finding.code, title: finding.code.replaceAll("_", " "), severity: finding.severity, summary: finding.message, evidenceIds: finding.evidenceIds, exposurePaise: finding.exposurePaise, confidence: finding.code === "ambiguous_evidence" ? 0.35 : 0.99, facts: [] }));
  const timeline = records.payments.map((payment) => ({ timestamp: payment.createdAt, label: `Payment ${payment.id} created`, evidenceIds: [payment.id] }));
  return investigationResultSchema.parse({ scenarioId, executionMode, investigationSummary: findings[0]?.summary || "No deterministic inconsistency detected.", alternativeHypotheses: findings.length ? ["A downstream state transition may explain the observed record relationship."] : [], findings, timeline, rootCause: { category: findings[0]?.code || "no_anomaly", summary: findings[0]?.summary || "No deterministic inconsistency detected.", confidence: findings[0]?.confidence || 0.99, evidenceIds: findings[0]?.evidenceIds || evidenceIds, facts: [], uncertainties: findings.length ? ["Resolution requires human approval."] : [] }, recommendedActions: actionsFor(detected.findings, evidenceIds), safety: { safe: true, humanApprovalRequired: true, uncertainty: findings.length ? ["No autonomous financial action is permitted."] : [], violations: [] }, trace: [{ step: 1, tool: "load_scenario", input: { scenarioId }, outcome: "completed", evidenceIds }, ...evidenceTrace, { step: evidenceTrace.length + 2, tool: "deterministic_rules", input: {}, outcome: "completed", evidenceIds: findings.flatMap((finding) => finding.evidenceIds) }], generatedAt: new Date().toISOString() });
}

export type InvestigationRun = { result: InvestigationResult; aiAnalysis?: GeminiAnalysis; fallbackReason?: string };

export async function runInvestigationDetailed(scenarioId: ScenarioId, requestedMode: ExecutionMode): Promise<InvestigationRun> {
  const { records } = runtimeCase(scenarioId);
  if (requestedMode === "rules-only") return { result: validateInvestigation(rulesResult(scenarioId, "rules-only"), records) };
  if (requestedMode === "deterministic-fallback") return { result: validateInvestigation(rulesResult(scenarioId, "deterministic-fallback"), records) };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.INVESTIGATION_TIMEOUT_MS || 9000));
  try {
    const ai = await investigateWithGemini(scenarioId, records, controller.signal);
    const authoritative = rulesResult(scenarioId, "rules-only");
    const result = investigationResultSchema.parse({ ...authoritative, executionMode: "live-ai", investigationSummary: ai.investigationSummary, alternativeHypotheses: ai.alternativeHypotheses, rootCause: { ...authoritative.rootCause, summary: ai.rootCause.summary, confidence: ai.rootCause.confidence, facts: ai.rootCause.facts, uncertainties: ai.rootCause.uncertainties }, recommendedActions: ai.recommendedActions.length ? ai.recommendedActions.map((action) => ({ ...action, requiresApproval: true as const, simulated: true as const })) : authoritative.recommendedActions, trace: [{ step: 1, tool: "load_scenario", input: { scenarioId }, outcome: "completed", evidenceIds: records.payments.map((payment) => payment.id) }, { step: 2, tool: "gemini_investigation", input: { model: process.env.GEMINI_MODEL || "gemini-2.5-flash" }, outcome: "completed", evidenceIds: [...ai.rootCause.evidenceIds, ...ai.recommendedActions.flatMap((action) => action.evidenceIds)] }], safety: { safe: true, humanApprovalRequired: true, uncertainty: ai.rootCause.uncertainties, violations: [] }, generatedAt: new Date().toISOString() });
    return { result: validateInvestigation(result, records), aiAnalysis: ai };
  } catch (error) {
    const fallback = rulesResult(scenarioId, "deterministic-fallback");
    const message = error instanceof Error ? error.message : "";
    const reason = message.startsWith("Gemini request failed:") ? message.replace("Gemini request failed:", "gemini_http_").trim() : message.startsWith("gemini_") ? message : "gemini_timeout_or_unavailable";
    return { result: { ...fallback, trace: [...fallback.trace, { step: fallback.trace.length + 1, tool: "gemini_investigation", input: { reason }, outcome: "rejected", evidenceIds: [] }] }, fallbackReason: reason };
  } finally {
    clearTimeout(timeout);
  }
}

export async function runInvestigation(scenarioId: ScenarioId, requestedMode: ExecutionMode): Promise<InvestigationResult> {
  return (await runInvestigationDetailed(scenarioId, requestedMode)).result;
}
