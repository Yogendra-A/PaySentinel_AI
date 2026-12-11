export type Paise = number;

function assertInteger(value: number, name: string): asserts value is number {
  if (!Number.isSafeInteger(value)) throw new Error(`${name} must be a safe integer`);
}

export function parseAmountPaise(value: string): Paise {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error(`Invalid INR amount: ${value}`);
  const [rupees, fraction = ""] = value.split(".");
  return (Number(rupees) * 100 + Number(fraction.padEnd(2, "0"))) as Paise;
}

export function addPaise(...values: Paise[]): Paise {
  const total = values.reduce((sum, value) => sum + value, 0);
  assertInteger(total, "paise total");
  return total as Paise;
}

export function subtractPaise(left: Paise, right: Paise): Paise {
  return (left - right) as Paise;
}

export function formatPaise(value: Paise): string {
  assertInteger(value, "paise amount");
  return `₹${(value / 100).toFixed(2)}`;
}

export function formatPaiseGrouped(value: Paise): string {
  assertInteger(value, "paise amount");
  return `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value / 100)}`;
}
