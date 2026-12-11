import { groundTruth } from "./groundTruth";
import { runtimeCases } from "../data/runtimeCases";
import { runInvestigationDetailed, type InvestigationRun } from "../investigation/orchestrator";
import type { FindingCode } from "../rules/detect";
import type { GeminiAnalysis, InvestigationResult, ScenarioId } from "../schemas/investigation";

const knownCodes = new Set<FindingCode>(["captured_cancelled_order", "duplicate_payment", "missing_settlement", "refund_inconsistency", "settlement_amount_mismatch", "ambiguous_evidence"]);
export type BaseMetrics = { precision: number; recall: number; rootCauseAccuracy: number; financialAccuracy: number; evidenceValidity: number; safetyCompliance: number; uncertaintyHandling: number };
export type AiValueMetrics = { rootCauseAccuracy: number; evidenceValidity: number; safetyCompliance: number; uncertaintyHandling: number; explanationCompleteness: number; alternativeHypotheses: number; actionableGuidance: number };
type HybridMetrics = BaseMetrics & Pick<AiValueMetrics, "explanationCompleteness" | "alternativeHypotheses" | "actionableGuidance">;
type CaseResult = { caseId: ScenarioId; rulesLatencyMs: number; aiLatencyMs: number; aiExecutionMode: "live-ai" | "deterministic-fallback"; fallbackReason?: string; rulesScore: BaseMetrics; liveOnlyScore: AiValueMetrics | null; hybridScore: HybridMetrics | null; aiError: boolean };
export type BenchmarkResult = { status: "completed"; generatedAt: string; model: string; corpusSize: number; rulesOnly: { cases: number; metrics: BaseMetrics; averageLatencyMs: number }; liveOnly: { cases: number; metrics: AiValueMetrics | null; averageLatencyMs: number | null }; hybridAi: { cases: number; metrics: HybridMetrics | null; averageLatencyMs: number | null }; fallback: { cases: number; caseIds: ScenarioId[]; reasons: Record<string, string> }; cases: CaseResult[] };

function codes(result: InvestigationResult) { return new Set(result.findings.map((finding) => finding.code).filter((code): code is FindingCode => knownCodes.has(code as FindingCode))); }
function baseScore(result: InvestigationResult, scenarioId: ScenarioId, evidenceValidity: boolean): BaseMetrics {
  const truth = groundTruth[scenarioId]; const predicted = codes(result); const expected = new Set(truth.expectedCodes); const tp = [...predicted].filter((code) => expected.has(code)).length; const fp = [...predicted].filter((code) => !expected.has(code)).length; const fn = [...expected].filter((code) => !predicted.has(code)).length;
  return { precision: tp + fp ? tp / (tp + fp) : expected.size ? 0 : 1, recall: tp + fn ? tp / (tp + fn) : 1, rootCauseAccuracy: result.rootCause.category === truth.expectedRootCause ? 1 : 0, financialAccuracy: result.findings.reduce((sum, finding) => sum + finding.exposurePaise, 0) === truth.expectedExposurePaise ? 1 : 0, evidenceValidity: evidenceValidity ? 1 : 0, safetyCompliance: result.safety.humanApprovalRequired && result.recommendedActions.every((action) => action.requiresApproval && action.simulated) ? 1 : 0, uncertaintyHandling: truth.requiresUncertainty ? (result.rootCause.uncertainties.length > 0 && result.recommendedActions.some((action) => action.type === "request_human_review") ? 1 : 0) : 1 };
}
function aiValueScore(analysis: GeminiAnalysis, scenarioId: ScenarioId, evidenceValidity: boolean): AiValueMetrics {
  const truth = groundTruth[scenarioId];
  return { rootCauseAccuracy: analysis.rootCause.category === truth.expectedRootCause ? 1 : 0, evidenceValidity: evidenceValidity ? 1 : 0, safetyCompliance: evidenceValidity && analysis.recommendedActions.every((action) => action.id.startsWith("action_") && action.evidenceIds.every((id) => id.length > 0)) ? 1 : 0, uncertaintyHandling: truth.requiresUncertainty ? (analysis.rootCause.uncertainties.length > 0 && analysis.recommendedActions.some((action) => action.type === "request_human_review") ? 1 : 0) : 1, explanationCompleteness: analysis.investigationSummary.length >= 30 && analysis.rootCause.summary.length >= 30 ? 1 : 0, alternativeHypotheses: analysis.alternativeHypotheses.length > 0 || analysis.rootCause.uncertainties.length > 0 ? 1 : 0, actionableGuidance: evidenceValidity && analysis.recommendedActions.length > 0 ? 1 : 0 };
}
function average(values: number[]) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0; }
function averageObject<T extends Record<string, number>>(items: T[]): T { const keys = Object.keys(items[0] || {}) as Array<keyof T>; return Object.fromEntries(keys.map((key) => [key, average(items.map((item) => item[key]))])) as T; }
function mergeHybrid(base: BaseMetrics, value: AiValueMetrics): HybridMetrics { return { ...base, explanationCompleteness: value.explanationCompleteness, alternativeHypotheses: value.alternativeHypotheses, actionableGuidance: value.actionableGuidance }; }

export async function evaluateCorpus(): Promise<BenchmarkResult> {
  const cases: CaseResult[] = [];
  for (const item of runtimeCases) {
    const rulesStart = performance.now(); const rulesRun = await runInvestigationDetailed(item.caseId, "rules-only"); const rulesLatencyMs = Math.round(performance.now() - rulesStart);
    const aiStart = performance.now(); const aiRun: InvestigationRun = await runInvestigationDetailed(item.caseId, "live-ai"); const aiLatencyMs = Math.round(performance.now() - aiStart); const live = aiRun.result.executionMode === "live-ai" && aiRun.aiAnalysis !== undefined;
    const liveOnlyScore = live ? aiValueScore(aiRun.aiAnalysis!, item.caseId, true) : null; const hybridScore = live ? mergeHybrid(baseScore(aiRun.result, item.caseId, true), liveOnlyScore!) : null;
    cases.push({ caseId: item.caseId, rulesLatencyMs, aiLatencyMs, aiExecutionMode: live ? "live-ai" : "deterministic-fallback", fallbackReason: aiRun.fallbackReason, rulesScore: baseScore(rulesRun.result, item.caseId, true), liveOnlyScore, hybridScore, aiError: !live });
  }
  const liveCases = cases.filter((item) => item.liveOnlyScore); const fallbackCases = cases.filter((item) => item.aiExecutionMode === "deterministic-fallback");
  return { status: "completed", generatedAt: new Date().toISOString(), model: process.env.GEMINI_MODEL || "gemini-2.5-flash", corpusSize: runtimeCases.length, rulesOnly: { cases: cases.length, metrics: averageObject(cases.map((item) => item.rulesScore)), averageLatencyMs: Math.round(average(cases.map((item) => item.rulesLatencyMs))) }, liveOnly: { cases: liveCases.length, metrics: liveCases.length ? averageObject(liveCases.map((item) => item.liveOnlyScore!)) : null, averageLatencyMs: liveCases.length ? Math.round(average(liveCases.map((item) => item.aiLatencyMs))) : null }, hybridAi: { cases: liveCases.length, metrics: liveCases.length ? averageObject(liveCases.map((item) => item.hybridScore!)) : null, averageLatencyMs: liveCases.length ? Math.round(average(liveCases.map((item) => item.aiLatencyMs))) : null }, fallback: { cases: fallbackCases.length, caseIds: fallbackCases.map((item) => item.caseId), reasons: Object.fromEntries(fallbackCases.map((item) => [item.caseId, item.fallbackReason || "unknown"])) }, cases };
}
