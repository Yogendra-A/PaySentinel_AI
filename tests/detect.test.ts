import { describe, expect, it } from "vitest";
import { runtimeCases } from "../lib/data/runtimeCases";
import { groundTruth } from "../lib/evaluation/groundTruth";
import { detectIncidents } from "../lib/rules/detect";

describe("deterministic incident detection", () => {
  it("detects each canonical incident from records", () => {
    for (const item of runtimeCases.slice(0, 6)) {
      const result = detectIncidents(item.caseId, item.records);
      expect(result.findings.map((finding) => finding.code)).toEqual(expect.arrayContaining(groundTruth[item.caseId].expectedCodes));
    }
  });

  it("does not report false positives for healthy and variation cases", () => {
    for (const item of runtimeCases.slice(6)) {
      expect(detectIncidents(item.caseId, item.records).findings).toEqual([]);
    }
  });

  it("returns rules-only execution mode", () => {
    expect(detectIncidents("healthy-payment", runtimeCases[6].records).executionMode).toBe("rules-only");
  });
});
