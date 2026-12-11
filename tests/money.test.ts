import { describe, expect, it } from "vitest";
import { addPaise, formatPaise, parseAmountPaise, subtractPaise } from "../lib/money";

describe("integer paise arithmetic", () => {
  it("parses and formats currency without floating point drift", () => {
    const amount = parseAmountPaise("1234.56");
    expect(amount).toBe(123456);
    expect(formatPaise(addPaise(amount, parseAmountPaise("0.44")))).toBe("₹1235.00");
  });

  it("supports exact subtraction", () => {
    expect(subtractPaise(parseAmountPaise("10.00"), parseAmountPaise("2.35"))).toBe(765);
  });

  it("rejects fractions beyond paise precision", () => {
    expect(() => parseAmountPaise("1.234")).toThrow();
  });
});
