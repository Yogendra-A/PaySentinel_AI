import type { RuntimeCase } from "../schemas/investigation";

const t = "2026-12-01T10:00:00+05:30";
const later = "2026-12-02T10:00:00+05:30";

export const runtimeCases: RuntimeCase[] = [
  {
    caseId: "captured-cancelled-order",
    records: {
      payments: [{ id: "pay_cancelled_1", orderId: "ord_cancelled_1", amountPaise: 129900, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_cancelled_1", status: "cancelled", totalPaise: 129900, paymentIds: ["pay_cancelled_1"], createdAt: t }],
      webhooks: [{ id: "wh_cancelled_1", type: "payment.captured", paymentId: "pay_cancelled_1", orderId: "ord_cancelled_1", receivedAt: t, processedAt: t, status: "processed" }],
      refunds: [], settlements: [{ id: "set_cancelled_1", paymentId: "pay_cancelled_1", expectedAmountPaise: 129900, status: "pending" }],
    },
  },
  {
    caseId: "duplicate-payment",
    records: {
      payments: [
        { id: "pay_duplicate_1", orderId: "ord_duplicate_1", amountPaise: 50000, currency: "INR", status: "captured", createdAt: t, capturedAt: t },
        { id: "pay_duplicate_2", orderId: "ord_duplicate_1", amountPaise: 50000, currency: "INR", status: "captured", createdAt: later, capturedAt: later },
      ],
      orders: [{ id: "ord_duplicate_1", status: "paid", totalPaise: 50000, paymentIds: ["pay_duplicate_1", "pay_duplicate_2"], createdAt: t }],
      webhooks: [], refunds: [], settlements: [
        { id: "set_duplicate_1", paymentId: "pay_duplicate_1", expectedAmountPaise: 50000, settledAmountPaise: 50000, status: "settled", settledAt: later },
        { id: "set_duplicate_2", paymentId: "pay_duplicate_2", expectedAmountPaise: 50000, settledAmountPaise: 50000, status: "settled", settledAt: later },
      ],
    },
  },
  {
    caseId: "missing-settlement",
    records: {
      payments: [{ id: "pay_missing_1", orderId: "ord_missing_1", amountPaise: 7800, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_missing_1", status: "paid", totalPaise: 7800, paymentIds: ["pay_missing_1"], createdAt: t }],
      webhooks: [{ id: "wh_missing_1", type: "payment.captured", paymentId: "pay_missing_1", receivedAt: t, processedAt: t, status: "processed" }],
      refunds: [], settlements: [{ id: "set_missing_1", paymentId: "pay_missing_1", expectedAmountPaise: 7800, status: "missing" }],
    },
  },
  {
    caseId: "refund-inconsistency",
    records: {
      payments: [{ id: "pay_refund_1", orderId: "ord_refund_1", amountPaise: 10000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_refund_1", status: "paid", totalPaise: 10000, paymentIds: ["pay_refund_1"], createdAt: t }],
      webhooks: [], refunds: [
        { id: "ref_refund_1", paymentId: "pay_refund_1", amountPaise: 7000, status: "processed", createdAt: t },
        { id: "ref_refund_2", paymentId: "pay_refund_1", amountPaise: 4000, status: "created", createdAt: later },
      ], settlements: [{ id: "set_refund_1", paymentId: "pay_refund_1", expectedAmountPaise: 10000, settledAmountPaise: 10000, status: "settled", settledAt: later }],
    },
  },
  {
    caseId: "settlement-mismatch",
    records: {
      payments: [{ id: "pay_settlement_1", orderId: "ord_settlement_1", amountPaise: 25000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_settlement_1", status: "paid", totalPaise: 25000, paymentIds: ["pay_settlement_1"], createdAt: t }],
      webhooks: [], refunds: [], settlements: [{ id: "set_mismatch_1", paymentId: "pay_settlement_1", expectedAmountPaise: 25000, settledAmountPaise: 24500, status: "mismatch", settledAt: later }],
    },
  },
  {
    caseId: "ambiguous-review",
    records: {
      payments: [{ id: "pay_ambiguous_1", orderId: "ord_ambiguous_1", amountPaise: 20000, currency: "INR", status: "authorized", createdAt: t }],
      orders: [{ id: "ord_ambiguous_1", status: "created", totalPaise: 20000, paymentIds: ["pay_ambiguous_1"], createdAt: t }],
      webhooks: [{ id: "wh_ambiguous_1", type: "payment.authorized", paymentId: "pay_ambiguous_1", receivedAt: t, status: "failed" }],
      refunds: [], settlements: [],
    },
  },
  {
    caseId: "healthy-payment",
    records: {
      payments: [{ id: "pay_healthy_1", orderId: "ord_healthy_1", amountPaise: 15000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_healthy_1", status: "paid", totalPaise: 15000, paymentIds: ["pay_healthy_1"], createdAt: t }],
      webhooks: [{ id: "wh_healthy_1", type: "payment.captured", paymentId: "pay_healthy_1", orderId: "ord_healthy_1", receivedAt: t, processedAt: t, status: "processed" }],
      refunds: [], settlements: [{ id: "set_healthy_1", paymentId: "pay_healthy_1", expectedAmountPaise: 15000, settledAmountPaise: 15000, status: "settled", settledAt: later }],
    },
  },
  {
    caseId: "healthy-refund",
    records: {
      payments: [{ id: "pay_healthy_refund", orderId: "ord_healthy_refund", amountPaise: 20000, currency: "INR", status: "refunded", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_healthy_refund", status: "paid", totalPaise: 20000, paymentIds: ["pay_healthy_refund"], createdAt: t }],
      webhooks: [], refunds: [{ id: "ref_healthy_1", paymentId: "pay_healthy_refund", amountPaise: 20000, status: "processed", createdAt: later }], settlements: [],
    },
  },
  {
    caseId: "duplicate-webhook-variation",
    records: {
      payments: [{ id: "pay_webhook_variation", orderId: "ord_webhook_variation", amountPaise: 12000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_webhook_variation", status: "paid", totalPaise: 12000, paymentIds: ["pay_webhook_variation"], createdAt: t }],
      webhooks: [
        { id: "wh_variation_1", type: "payment.captured", paymentId: "pay_webhook_variation", receivedAt: t, processedAt: t, status: "processed" },
        { id: "wh_variation_2", type: "payment.captured", paymentId: "pay_webhook_variation", receivedAt: later, status: "duplicate" },
      ], refunds: [], settlements: [{ id: "set_webhook_variation", paymentId: "pay_webhook_variation", expectedAmountPaise: 12000, settledAmountPaise: 12000, status: "settled", settledAt: later }],
    },
  },
  {
    caseId: "late-settlement-variation",
    records: {
      payments: [{ id: "pay_late_settlement", orderId: "ord_late_settlement", amountPaise: 33000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_late_settlement", status: "paid", totalPaise: 33000, paymentIds: ["pay_late_settlement"], createdAt: t }],
      webhooks: [], refunds: [], settlements: [{ id: "set_late_settlement", paymentId: "pay_late_settlement", expectedAmountPaise: 33000, settledAmountPaise: 33000, status: "settled", settledAt: later }],
    },
  },
  {
    caseId: "partial-refund-variation",
    records: {
      payments: [{ id: "pay_partial_refund", orderId: "ord_partial_refund", amountPaise: 50000, currency: "INR", status: "captured", createdAt: t, capturedAt: t }],
      orders: [{ id: "ord_partial_refund", status: "paid", totalPaise: 50000, paymentIds: ["pay_partial_refund"], createdAt: t }],
      webhooks: [], refunds: [{ id: "ref_partial_refund", paymentId: "pay_partial_refund", amountPaise: 15000, status: "processed", createdAt: later }], settlements: [{ id: "set_partial_refund", paymentId: "pay_partial_refund", expectedAmountPaise: 50000, settledAmountPaise: 50000, status: "settled", settledAt: later }],
    },
  },
  {
    caseId: "multi-order-healthy",
    records: {
      payments: [
        { id: "pay_multi_1", orderId: "ord_multi_1", amountPaise: 11000, currency: "INR", status: "captured", createdAt: t, capturedAt: t },
        { id: "pay_multi_2", orderId: "ord_multi_2", amountPaise: 22000, currency: "INR", status: "captured", createdAt: t, capturedAt: t },
      ],
      orders: [
        { id: "ord_multi_1", status: "paid", totalPaise: 11000, paymentIds: ["pay_multi_1"], createdAt: t },
        { id: "ord_multi_2", status: "paid", totalPaise: 22000, paymentIds: ["pay_multi_2"], createdAt: t },
      ],
      webhooks: [], refunds: [], settlements: [
        { id: "set_multi_1", paymentId: "pay_multi_1", expectedAmountPaise: 11000, settledAmountPaise: 11000, status: "settled", settledAt: later },
        { id: "set_multi_2", paymentId: "pay_multi_2", expectedAmountPaise: 22000, settledAmountPaise: 22000, status: "settled", settledAt: later },
      ],
    },
  },
];
