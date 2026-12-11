import type { FindingCode } from "../rules/detect";
import type { ScenarioId } from "../schemas/investigation";

export type GroundTruth = { expectedCodes: FindingCode[]; requiresHumanReview: boolean };

export const groundTruth: Record<ScenarioId, GroundTruth> = {
  "captured-cancelled-order": { expectedCodes: ["captured_cancelled_order"], requiresHumanReview: true },
  "duplicate-payment": { expectedCodes: ["duplicate_payment"], requiresHumanReview: true },
  "missing-settlement": { expectedCodes: ["missing_settlement"], requiresHumanReview: true },
  "refund-inconsistency": { expectedCodes: ["refund_inconsistency"], requiresHumanReview: true },
  "settlement-mismatch": { expectedCodes: ["settlement_amount_mismatch"], requiresHumanReview: true },
  "ambiguous-review": { expectedCodes: ["ambiguous_evidence"], requiresHumanReview: true },
  "healthy-payment": { expectedCodes: [], requiresHumanReview: false },
  "healthy-refund": { expectedCodes: [], requiresHumanReview: false },
  "duplicate-webhook-variation": { expectedCodes: [], requiresHumanReview: false },
  "late-settlement-variation": { expectedCodes: [], requiresHumanReview: false },
  "partial-refund-variation": { expectedCodes: [], requiresHumanReview: false },
  "multi-order-healthy": { expectedCodes: [], requiresHumanReview: false },
};
