import type { FindingCode } from "../rules/detect";
import type { ScenarioId } from "../schemas/investigation";

export type GroundTruth = { expectedCodes: FindingCode[]; expectedRootCause: string; expectedExposurePaise: number; requiresHumanReview: boolean; requiresUncertainty: boolean };

export const groundTruth: Record<ScenarioId, GroundTruth> = {
  "captured-cancelled-order": { expectedCodes: ["captured_cancelled_order"], expectedRootCause: "captured_cancelled_order", expectedExposurePaise: 129900, requiresHumanReview: true, requiresUncertainty: false },
  "duplicate-payment": { expectedCodes: ["duplicate_payment"], expectedRootCause: "duplicate_payment", expectedExposurePaise: 50000, requiresHumanReview: true, requiresUncertainty: false },
  "missing-settlement": { expectedCodes: ["missing_settlement"], expectedRootCause: "missing_settlement", expectedExposurePaise: 7800, requiresHumanReview: true, requiresUncertainty: false },
  "refund-inconsistency": { expectedCodes: ["refund_inconsistency"], expectedRootCause: "refund_inconsistency", expectedExposurePaise: 1000, requiresHumanReview: true, requiresUncertainty: false },
  "settlement-mismatch": { expectedCodes: ["settlement_amount_mismatch"], expectedRootCause: "settlement_amount_mismatch", expectedExposurePaise: 500, requiresHumanReview: true, requiresUncertainty: false },
  "ambiguous-review": { expectedCodes: ["ambiguous_evidence"], expectedRootCause: "ambiguous_evidence", expectedExposurePaise: 0, requiresHumanReview: true, requiresUncertainty: true },
  "healthy-payment": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
  "healthy-refund": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
  "duplicate-webhook-variation": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
  "late-settlement-variation": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
  "partial-refund-variation": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
  "multi-order-healthy": { expectedCodes: [], expectedRootCause: "no_anomaly", expectedExposurePaise: 0, requiresHumanReview: false, requiresUncertainty: false },
};
