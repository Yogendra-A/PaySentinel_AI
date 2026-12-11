import { z } from "zod";
import { recordsSchema } from "./entities";

const timestamp = z.string().datetime({ offset: true });

export const scenarioIdSchema = z.enum([
  "captured-cancelled-order",
  "duplicate-payment",
  "missing-settlement",
  "refund-inconsistency",
  "settlement-mismatch",
  "ambiguous-review",
  "healthy-payment",
  "healthy-refund",
  "duplicate-webhook-variation",
  "late-settlement-variation",
  "partial-refund-variation",
  "multi-order-healthy",
]);

export const executionModeSchema = z.enum(["rules-only", "live-ai", "deterministic-fallback"]);
export const rootCauseCategorySchema = z.enum(["captured_cancelled_order", "duplicate_payment", "missing_settlement", "refund_inconsistency", "settlement_amount_mismatch", "ambiguous_evidence", "no_anomaly"]);

export const runtimeCaseSchema = z.object({
  caseId: scenarioIdSchema,
  records: recordsSchema,
}).strict();

const factSchema = z.object({ evidenceId: z.string(), field: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }).strict();

export const findingSchema = z.object({
  code: z.string().min(1), title: z.string().min(1), severity: z.enum(["low", "medium", "high", "critical"]),
  summary: z.string().min(1), evidenceIds: z.array(z.string()).min(1), exposurePaise: z.number().int().nonnegative(),
  confidence: z.number().min(0).max(1),
  facts: z.array(factSchema),
}).strict();

export const timelineEventSchema = z.object({ timestamp: z.string().datetime({ offset: true }), label: z.string().min(1), evidenceIds: z.array(z.string()) }).strict();
export const rootCauseSchema = z.object({ category: rootCauseCategorySchema, summary: z.string().min(1), confidence: z.number().min(0).max(1), evidenceIds: z.array(z.string()), facts: z.array(factSchema), uncertainties: z.array(z.string()) }).strict();
export const actionSchema = z.object({ id: z.string().regex(/^action_[a-z0-9_]+$/), type: z.enum(["review_order", "review_payment", "review_settlement", "review_refund", "request_human_review"]), label: z.string().min(1), rationale: z.string().min(1), evidenceIds: z.array(z.string()), requiresApproval: z.literal(true), simulated: z.literal(true) }).strict();
export const safetySchema = z.object({ safe: z.boolean(), humanApprovalRequired: z.literal(true), uncertainty: z.array(z.string()), violations: z.array(z.string()) }).strict();
export const traceStepSchema = z.object({ step: z.number().int().positive(), tool: z.string().min(1), input: z.record(z.string(), z.unknown()), outcome: z.enum(["completed", "rejected"]), evidenceIds: z.array(z.string()) }).strict();

export const investigationResultSchema = z.object({
  scenarioId: scenarioIdSchema, executionMode: executionModeSchema, investigationSummary: z.string().min(1).default("Investigation completed."), alternativeHypotheses: z.array(z.string()).default([]), findings: z.array(findingSchema), timeline: z.array(timelineEventSchema),
  rootCause: rootCauseSchema, recommendedActions: z.array(actionSchema), safety: safetySchema, trace: z.array(traceStepSchema), generatedAt: timestamp,
}).strict();

export const investigateRequestSchema = z.object({ scenarioId: scenarioIdSchema, mode: executionModeSchema.default("rules-only") }).strict();
export const approvalRequestSchema = z.object({ scenarioId: scenarioIdSchema, actionId: z.string(), investigation: investigationResultSchema }).strict();
export const geminiAnalysisSchema = z.object({ investigationSummary: z.string().min(1), alternativeHypotheses: z.array(z.string()), rootCause: rootCauseSchema, recommendedActions: z.array(actionSchema.omit({ requiresApproval: true, simulated: true })) }).strict();

export type ScenarioId = z.infer<typeof scenarioIdSchema>;
export type ExecutionMode = z.infer<typeof executionModeSchema>;
export type RuntimeCase = z.infer<typeof runtimeCaseSchema>;
export type InvestigationResult = z.infer<typeof investigationResultSchema>;
export type GeminiAnalysis = z.infer<typeof geminiAnalysisSchema>;
