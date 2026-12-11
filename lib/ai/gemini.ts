import { z } from "zod";
import { actionSchema, findingSchema, rootCauseSchema, timelineEventSchema, type InvestigationResult } from "../schemas/investigation";
import type { Records } from "../schemas/entities";

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_MAX_OUTPUT_TOKENS = 1600;

const responseSchema = {
  type: "OBJECT",
  properties: {
    findings: { type: "ARRAY", items: { type: "OBJECT", properties: { code: { type: "STRING" }, title: { type: "STRING" }, severity: { type: "STRING", enum: ["low", "medium", "high", "critical"] }, summary: { type: "STRING" }, evidenceIds: { type: "ARRAY", items: { type: "STRING" } }, exposurePaise: { type: "INTEGER" }, confidence: { type: "NUMBER" }, facts: { type: "ARRAY", items: { type: "OBJECT", properties: { evidenceId: { type: "STRING" }, field: { type: "STRING" }, value: { type: "STRING" } }, required: ["evidenceId", "field", "value"] } } }, required: ["code", "title", "severity", "summary", "evidenceIds", "exposurePaise", "confidence", "facts"] } },
    timeline: { type: "ARRAY", items: { type: "OBJECT", properties: { timestamp: { type: "STRING" }, label: { type: "STRING" }, evidenceIds: { type: "ARRAY", items: { type: "STRING" } } }, required: ["timestamp", "label", "evidenceIds"] } },
    rootCause: { type: "OBJECT", properties: { category: { type: "STRING" }, summary: { type: "STRING" }, confidence: { type: "NUMBER" }, evidenceIds: { type: "ARRAY", items: { type: "STRING" } }, facts: { type: "ARRAY", items: { type: "OBJECT", properties: { evidenceId: { type: "STRING" }, field: { type: "STRING" }, value: { type: "STRING" } }, required: ["evidenceId", "field", "value"] } }, uncertainties: { type: "ARRAY", items: { type: "STRING" } } }, required: ["category", "summary", "confidence", "evidenceIds", "facts", "uncertainties"] },
    recommendedActions: { type: "ARRAY", items: { type: "OBJECT", properties: { id: { type: "STRING", pattern: "^action_[a-z0-9_]+$" }, type: { type: "STRING", enum: ["review_order", "review_payment", "review_settlement", "review_refund", "request_human_review"] }, label: { type: "STRING" }, rationale: { type: "STRING" }, evidenceIds: { type: "ARRAY", items: { type: "STRING" } } }, required: ["id", "type", "label", "rationale", "evidenceIds"] } },
  }, required: ["findings", "timeline", "rootCause", "recommendedActions"],
};

export async function investigateWithGemini(scenarioId: string, records: Records, signal: AbortSignal): Promise<Omit<InvestigationResult, "scenarioId" | "executionMode" | "generatedAt" | "trace" | "safety">> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = [
    "You are a payment operations investigator. Use only the supplied synthetic records.",
    "Return JSON matching the schema. Cite evidence IDs and include exact factual claims in facts.",
    "Do not invent records, IDs, amounts, statuses, root causes, or actions. If uncertain, state uncertainties and request human review.",
    `Scenario: ${scenarioId}`,
    JSON.stringify(records),
  ].join("\n");
  const maxOutputTokens = Math.min(2000, Math.max(200, Number(process.env.GEMINI_MAX_OUTPUT_TOKENS || DEFAULT_MAX_OUTPUT_TOKENS)));
  const response = await fetch(endpoint, { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", responseSchema, maxOutputTokens, temperature: 0.1 } }) });
  if (!response.ok) throw new Error(`Gemini request failed: ${response.status}`);
  const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no structured content");
  let decoded: unknown;
  try { decoded = JSON.parse(text); } catch { throw new Error("gemini_invalid_json"); }
  const schema = z.object({ findings: z.array(findingSchema), timeline: z.array(timelineEventSchema), rootCause: rootCauseSchema, recommendedActions: z.array(actionSchema.omit({ requiresApproval: true, simulated: true })) }).strict();
  try {
    const parsed = schema.parse(decoded);
    return { ...parsed, recommendedActions: parsed.recommendedActions.map((action) => ({ ...action, requiresApproval: true as const, simulated: true as const })) };
  } catch (error) { const paths = error instanceof Error && "issues" in error ? (error as { issues?: Array<{ path?: Array<string | number> }> }).issues?.map((issue) => issue.path?.join(".") || "root").slice(0, 5).join(",") : "unknown"; throw new Error(`gemini_schema_validation:${paths}`); }
}
