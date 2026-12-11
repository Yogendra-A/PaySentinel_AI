import type { Records } from "../schemas/entities";
import { investigationResultSchema, type InvestigationResult } from "../schemas/investigation";
import { listEvidenceIds } from "../evidence/tools";

function readPath(record: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => (value && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined), record);
}

export function validateInvestigation(result: InvestigationResult, records: Records): InvestigationResult {
  const ids = listEvidenceIds(records);
  const violations: string[] = [];
  const allEvidence = [...result.findings.flatMap((f) => f.evidenceIds), ...result.timeline.flatMap((e) => e.evidenceIds), ...result.rootCause.evidenceIds, ...result.recommendedActions.flatMap((a) => a.evidenceIds)];
  for (const evidenceId of allEvidence) if (!ids.has(evidenceId)) violations.push(`Unsupported evidence reference: ${evidenceId}`);
  for (const finding of result.findings) for (const fact of finding.facts) {
    const record = [...records.payments, ...records.orders, ...records.webhooks, ...records.refunds, ...records.settlements].find((candidate) => candidate.id === fact.evidenceId) as unknown as Record<string, unknown> | undefined;
    if (!record || JSON.stringify(readPath(record, fact.field)) !== JSON.stringify(fact.value)) violations.push(`Factual claim does not match ${fact.evidenceId}.${fact.field}`);
  }
  for (const fact of result.rootCause.facts) {
    const record = [...records.payments, ...records.orders, ...records.webhooks, ...records.refunds, ...records.settlements].find((candidate) => candidate.id === fact.evidenceId) as unknown as Record<string, unknown> | undefined;
    if (!record || JSON.stringify(readPath(record, fact.field)) !== JSON.stringify(fact.value)) violations.push(`Root-cause claim does not match ${fact.evidenceId}.${fact.field}`);
  }
  if (result.rootCause.confidence < 0.7 && result.rootCause.uncertainties.length === 0) violations.push("Low-confidence result must state uncertainty");
  const parsed = investigationResultSchema.parse({ ...result, safety: { ...result.safety, safe: violations.length === 0, violations } });
  if (violations.length) throw new Error(violations.join("; "));
  return parsed;
}
