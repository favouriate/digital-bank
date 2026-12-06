import { z } from "zod";

export const transferInput = z.strictObject({
  receiverWalletId: z.uuid(),
  amount: z.string().regex(/^[1-9]\d{0,14}(?:\.\d{1,4})?$/),
});

export const transferRecord = z.object({
  id: z.uuid(),
  senderWalletId: z.uuid(),
  receiverWalletId: z.uuid(),
  amount: z.string().regex(/^\d+\.\d{4}$/),
  currency: z.literal("NGN"),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "REVERSED"]),
  reference: z.string(),
  createdAt: z.iso.datetime(),
});

export const transferPage = z.object({
  data: z.array(transferRecord),
  pagination: z.object({ nextCursor: z.uuid().nullable(), hasNextPage: z.boolean() }),
});

export const transferAttempt = z.object({
  key: z.uuid(),
  input: transferInput,
  createdAt: z.number().finite(),
});

export type TransferAttempt = z.infer<typeof transferAttempt>;
export type TransferRecord = z.infer<typeof transferRecord>;
