import { z } from "zod";
import { recordsSchema } from "./entities";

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

export const runtimeCaseSchema = z.object({
  caseId: scenarioIdSchema,
  records: recordsSchema,
}).strict();

export type ScenarioId = z.infer<typeof scenarioIdSchema>;
export type ExecutionMode = z.infer<typeof executionModeSchema>;
export type RuntimeCase = z.infer<typeof runtimeCaseSchema>;
