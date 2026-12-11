import type { Records } from "../schemas/entities";

export type EvidenceKind = "payment" | "order" | "webhook" | "refund" | "settlement";
export type EvidenceItem = { id: string; kind: EvidenceKind; record: Record<string, unknown> };

function item(kind: EvidenceKind, record: Record<string, unknown>): EvidenceItem {
  return { id: String(record.id), kind, record };
}

export function listEvidenceIds(records: Records): Set<string> {
  return new Set([
    ...records.payments.map((value) => value.id), ...records.orders.map((value) => value.id),
    ...records.webhooks.map((value) => value.id), ...records.refunds.map((value) => value.id), ...records.settlements.map((value) => value.id),
  ]);
}

export function getPayment(records: Records, id: string): EvidenceItem | null {
  const value = records.payments.find((record) => record.id === id);
  return value ? item("payment", value) : null;
}
export function getOrder(records: Records, id: string): EvidenceItem | null {
  const value = records.orders.find((record) => record.id === id);
  return value ? item("order", value) : null;
}
export function getWebhooks(records: Records, paymentId?: string): EvidenceItem[] {
  return records.webhooks.filter((record) => !paymentId || record.paymentId === paymentId).map((record) => item("webhook", record));
}
export function getRefunds(records: Records, paymentId?: string): EvidenceItem[] {
  return records.refunds.filter((record) => !paymentId || record.paymentId === paymentId).map((record) => item("refund", record));
}
export function getSettlement(records: Records, paymentId: string): EvidenceItem | null {
  const value = records.settlements.find((record) => record.paymentId === paymentId);
  return value ? item("settlement", value) : null;
}

export const evidenceTools = { getPayment, getOrder, getWebhooks, getRefunds, getSettlement };
