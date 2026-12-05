import { z } from "zod";

const decimal = z.string().regex(/^-?\d+\.\d{4}$/);

export const walletSchema = z.object({
  id: z.uuid(),
  currency: z.literal("NGN"),
  status: z.enum(["ACTIVE", "FROZEN", "CLOSED"]),
  balance: decimal,
  createdAt: z.iso.datetime(),
});

export const ledgerSchema = z.object({
  data: z.array(z.object({
    id: z.uuid(),
    amount: decimal,
    direction: z.enum(["DEBIT", "CREDIT"]),
    reference: z.string(),
    description: z.string().nullable(),
    createdAt: z.iso.datetime(),
  })),
  pagination: z.object({
    nextCursor: z.uuid().nullable(),
    hasNextPage: z.boolean(),
  }),
});

export function formatNaira(amount: string) {
  const negative = amount.startsWith("-");
  const [whole, fraction] = (negative ? amount.slice(1) : amount).split(".");
  return `${negative ? "−" : ""}₦${new Intl.NumberFormat("en-NG").format(BigInt(whole))}.${fraction}`;
}
