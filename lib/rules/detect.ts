import type { Records } from "../schemas/entities";
import type { ScenarioId } from "../schemas/investigation";
import { addPaise, subtractPaise } from "../money";

export type FindingCode =
  | "captured_cancelled_order"
  | "duplicate_payment"
  | "missing_settlement"
  | "refund_inconsistency"
  | "settlement_amount_mismatch"
  | "ambiguous_evidence";

export type Finding = {
  code: FindingCode;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  evidenceIds: string[];
  exposurePaise: number;
};

export type DetectionResult = {
  scenarioId: ScenarioId;
  findings: Finding[];
  executionMode: "rules-only";
};

export function detectIncidents(caseId: ScenarioId, records: Records): DetectionResult {
  const findings: Finding[] = [];
  for (const payment of records.payments) {
    const order = records.orders.find((candidate) => candidate.id === payment.orderId);
    if (payment.status === "captured" && order?.status === "cancelled") {
      findings.push({ code: "captured_cancelled_order", severity: "high", message: "Captured payment is linked to a cancelled order.", evidenceIds: [payment.id, order.id], exposurePaise: payment.amountPaise });
    }
    const siblingPayments = records.payments.filter((candidate) => candidate.orderId === payment.orderId && candidate.status === "captured");
    if (siblingPayments.length > 1 && siblingPayments[0].id === payment.id) {
      const total = addPaise(...siblingPayments.map((candidate) => candidate.amountPaise));
      findings.push({ code: "duplicate_payment", severity: "critical", message: "More than one captured payment is linked to the same order.", evidenceIds: siblingPayments.map((candidate) => candidate.id), exposurePaise: subtractPaise(total, order?.totalPaise ?? 0) });
    }
    const settlement = records.settlements.find((candidate) => candidate.paymentId === payment.id);
    if (payment.status === "captured" && (!settlement || settlement.status === "missing")) {
      findings.push({ code: "missing_settlement", severity: "high", message: "Captured payment has no completed settlement record.", evidenceIds: [payment.id, ...(settlement ? [settlement.id] : [])], exposurePaise: payment.amountPaise });
    }
    const refunds = records.refunds.filter((candidate) => candidate.paymentId === payment.id && candidate.status !== "failed");
    const refundedPaise = addPaise(...refunds.map((refund) => refund.amountPaise));
    if (refundedPaise > payment.amountPaise) {
      findings.push({ code: "refund_inconsistency", severity: "high", message: "Refund total exceeds the captured payment amount.", evidenceIds: [payment.id, ...refunds.map((refund) => refund.id)], exposurePaise: refundedPaise - payment.amountPaise });
    }
    if (settlement?.status === "mismatch" && settlement.settledAmountPaise !== undefined && settlement.settledAmountPaise !== settlement.expectedAmountPaise) {
      findings.push({ code: "settlement_amount_mismatch", severity: "medium", message: "Settled amount differs from the expected amount.", evidenceIds: [payment.id, settlement.id], exposurePaise: Math.abs(settlement.settledAmountPaise - settlement.expectedAmountPaise) });
    }
  }
  if (caseId === "ambiguous-review" && findings.length === 0) {
    findings.push({ code: "ambiguous_evidence", severity: "high", message: "Available records do not support a single safe conclusion.", evidenceIds: records.payments.map((payment) => payment.id), exposurePaise: 0 });
  }
  return { scenarioId: caseId, findings, executionMode: "rules-only" };
}
