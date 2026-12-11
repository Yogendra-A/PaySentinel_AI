import { describe, expect, it } from "vitest";
import { recordsSchema } from "../lib/schemas/entities";
import { runtimeCaseSchema } from "../lib/schemas/investigation";
import { runtimeCases } from "../lib/data/runtimeCases";

describe("runtime schemas", () => {
  it("validates all runtime cases", () => {
    expect(runtimeCases).toHaveLength(12);
    expect(runtimeCases.every((item) => runtimeCaseSchema.safeParse(item).success)).toBe(true);
  });

  it("rejects malformed records and unknown fields", () => {
    const malformed = { ...runtimeCases[0].records, payments: [{ ...runtimeCases[0].records.payments[0], amountPaise: 1.5, extra: true }] };
    expect(recordsSchema.safeParse(malformed).success).toBe(false);
  });
});
