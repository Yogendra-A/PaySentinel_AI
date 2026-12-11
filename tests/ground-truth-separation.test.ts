import { expect, it } from "vitest";
import { groundTruth } from "../lib/evaluation/groundTruth";
import { runtimeCases } from "../lib/data/runtimeCases";

it("keeps evaluation labels separate from runtime records", () => {
  expect(Object.keys(groundTruth)).toHaveLength(runtimeCases.length);
  for (const item of runtimeCases) {
    expect(item).not.toHaveProperty("expectedCodes");
    expect(item.records).not.toHaveProperty("rootCause");
    expect(item.records).not.toHaveProperty("anomaly");
  }
});
