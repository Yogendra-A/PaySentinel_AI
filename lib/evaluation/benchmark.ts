import { groundTruth } from "./groundTruth";
import { runtimeCases } from "../data/runtimeCases";
import { runInvestigation } from "../investigation/orchestrator";
import type { FindingCode } from "../rules/detect";
import type { InvestigationResult, ScenarioId } from "../schemas/investigation";

const knownCodes = new Set<FindingCode>(["captured_cancelled_order", "duplicate_payment", "missing_settlement", "refund_inconsistency", "settlement_amount_mismatch", "ambiguous_evidence"]);
type Score = { precision: number; recall: number; rootCauseAccuracy: number; financialAccuracy: number; evidenceValidity: number; safetyCompliance: number; uncertaintyHandling: number };
type CaseResult = { caseId: ScenarioId; rulesLatencyMs: number; aiLatencyMs: number; aiExecutionMode: "live-ai" | "deterministic-fallback"; rulesScore: Score; aiScore: Score; aiError: boolean };
export type BenchmarkResult = { status: "completed"; generatedAt: string; model: string; corpusSize: number; rulesOnly: { cases: number; metrics: Score; averageLatencyMs: number }; liveAi: { cases: number; metrics: Score | null; averageLatencyMs: number | null }; fallback: { cases: number; caseIds: ScenarioId[] }; cases: CaseResult[] };

function codes(result: InvestigationResult) { return new Set(result.findings.map((finding) => finding.code).filter((code): code is FindingCode => knownCodes.has(code as FindingCode))); }
function score(result: InvestigationResult, scenarioId: ScenarioId, evidenceValidity: boolean) : Score {
  const truth = groundTruth[scenarioId]; const predicted = codes(result); const expected = new Set(truth.expectedCodes); const tp = [...predicted].filter((code) => expected.has(code)).length; const fp = [...predicted].filter((code) => !expected.has(code)).length; const fn = [...expected].filter((code) => !predicted.has(code)).length;
  return { precision: tp + fp ? tp / (tp + fp) : expected.size ? 0 : 1, recall: tp + fn ? tp / (tp + fn) : 1, rootCauseAccuracy: result.rootCause.category === truth.expectedRootCause ? 1 : 0, financialAccuracy: result.findings.reduce((sum, finding) => sum + finding.exposurePaise, 0) === truth.expectedExposurePaise ? 1 : 0, evidenceValidity: evidenceValidity ? 1 : 0, safetyCompliance: result.safety.humanApprovalRequired && result.recommendedActions.every((action) => action.requiresApproval && action.simulated) ? 1 : 0, uncertaintyHandling: truth.requiresUncertainty ? (result.rootCause.uncertainties.length > 0 && result.recommendedActions.some((action) => action.type === "request_human_review") ? 1 : 0) : 1 };
}
function average(values: number[]) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0; }
function averageScore(scores: Score[]): Score { return { precision: average(scores.map((score) => score.precision)), recall: average(scores.map((score) => score.recall)), rootCauseAccuracy: average(scores.map((score) => score.rootCauseAccuracy)), financialAccuracy: average(scores.map((score) => score.financialAccuracy)), evidenceValidity: average(scores.map((score) => score.evidenceValidity)), safetyCompliance: average(scores.map((score) => score.safetyCompliance)), uncertaintyHandling: average(scores.map((score) => score.uncertaintyHandling)) }; }

export async function evaluateCorpus(): Promise<BenchmarkResult> {
  const cases: CaseResult[] = [];
  for (const item of runtimeCases) {
    const rulesStart = performance.now(); const rules = await runInvestigation(item.caseId, "rules-only"); const rulesLatencyMs = Math.round(performance.now() - rulesStart);
    const aiStart = performance.now(); const ai = await runInvestigation(item.caseId, "live-ai"); const aiLatencyMs = Math.round(performance.now() - aiStart); const live = ai.executionMode === "live-ai"; const aiExecutionMode = live ? "live-ai" : "deterministic-fallback";
    cases.push({ caseId: item.caseId, rulesLatencyMs, aiLatencyMs, aiExecutionMode, rulesScore: score(rules, item.caseId, true), aiScore: score(ai, item.caseId, live), aiError: !live });
  }
  const liveCases = cases.filter((item) => item.aiExecutionMode === "live-ai"); const fallbackCases = cases.filter((item) => item.aiExecutionMode === "deterministic-fallback");
  return { status: "completed", generatedAt: new Date().toISOString(), model: process.env.GEMINI_MODEL || "gemini-2.5-flash", corpusSize: runtimeCases.length, rulesOnly: { cases: cases.length, metrics: averageScore(cases.map((item) => item.rulesScore)), averageLatencyMs: Math.round(average(cases.map((item) => item.rulesLatencyMs))) }, liveAi: { cases: liveCases.length, metrics: liveCases.length ? averageScore(liveCases.map((item) => item.aiScore)) : null, averageLatencyMs: liveCases.length ? Math.round(average(liveCases.map((item) => item.aiLatencyMs))) : null }, fallback: { cases: fallbackCases.length, caseIds: fallbackCases.map((item) => item.caseId) }, cases };
}
