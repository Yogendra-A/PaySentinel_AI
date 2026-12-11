import { z } from "zod";

const id = z.string().regex(/^[a-z]+_[a-z0-9_]+$/);
const timestamp = z.string().datetime({ offset: true });
const paise = z.number().int().nonnegative().safe();

export const paymentSchema = z.object({
  id,
  orderId: id,
  amountPaise: paise,
  currency: z.literal("INR"),
  status: z.enum(["authorized", "captured", "failed", "refunded"]),
  createdAt: timestamp,
  capturedAt: timestamp.optional(),
}).strict();

export const orderSchema = z.object({
  id,
  status: z.enum(["created", "paid", "cancelled", "fulfilled"]),
  totalPaise: paise,
  paymentIds: z.array(id),
  createdAt: timestamp,
}).strict();

export const webhookSchema = z.object({
  id,
  type: z.string().min(1),
  paymentId: id.optional(),
  orderId: id.optional(),
  receivedAt: timestamp,
  processedAt: timestamp.optional(),
  status: z.enum(["processed", "failed", "duplicate"]),
}).strict();

export const refundSchema = z.object({
  id,
  paymentId: id,
  amountPaise: paise,
  status: z.enum(["created", "processed", "failed"]),
  createdAt: timestamp,
}).strict();

export const settlementSchema = z.object({
  id,
  paymentId: id,
  expectedAmountPaise: paise,
  settledAmountPaise: paise.optional(),
  status: z.enum(["pending", "settled", "missing", "mismatch"]),
  settledAt: timestamp.optional(),
}).strict();

export const recordsSchema = z.object({
  payments: z.array(paymentSchema),
  orders: z.array(orderSchema),
  webhooks: z.array(webhookSchema),
  refunds: z.array(refundSchema),
  settlements: z.array(settlementSchema),
}).strict();

export type Payment = z.infer<typeof paymentSchema>;
export type Order = z.infer<typeof orderSchema>;
export type WebhookEvent = z.infer<typeof webhookSchema>;
export type Refund = z.infer<typeof refundSchema>;
export type Settlement = z.infer<typeof settlementSchema>;
export type Records = z.infer<typeof recordsSchema>;
