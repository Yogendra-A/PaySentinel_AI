import { describe, expect, it } from "vitest";
import benchmark from "../lib/evaluation/benchmark-results.json";
import { runtimeCases } from "../lib/data/runtimeCases";

describe("saved evaluation benchmark", () => {
  it("contains a sanitized complete corpus result", () => {
    expect(benchmark.status).toBe("completed");
    expect(benchmark.corpusSize).toBe(runtimeCases.length);
    expect(benchmark.liveOnly.cases + benchmark.fallback.cases).toBe(runtimeCases.length);
    expect(benchmark.cases).toHaveLength(runtimeCases.length);
    expect(JSON.stringify(benchmark)).not.toMatch(/expectedCodes|rootCauseLabel|groundTruth|apiKey/i);
  });

  it("distinguishes live AI and fallback cases", () => {
    const live = benchmark.cases.filter((item) => item.aiExecutionMode === "live-ai");
    const fallback = benchmark.cases.filter((item) => item.aiExecutionMode === "deterministic-fallback");
    expect(live).toHaveLength(benchmark.liveOnly.cases);
    expect(fallback).toHaveLength(benchmark.fallback.cases);
    expect(live.every((item) => !item.aiError)).toBe(true);
    expect(fallback.every((item) => item.aiError)).toBe(true);
  });
});
