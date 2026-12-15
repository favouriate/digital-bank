import { z } from "zod";

export const fundingAmount = z.string().regex(/^[1-9]\d{0,7}(?:\.\d{1,4})?$/)
  .pipe(z.string().refine((value) => {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole + fraction.padEnd(4, "0")) <= BigInt(100_000_000_000);
  }));

const decimal = z.string().regex(/^-?\d+\.\d{4}$/);

export const fundingRecord = z.object({
  reference: z.uuid(),
  amount: decimal,
  currency: z.literal("NGN"),
  status: z.enum(["PENDING", "COMPLETED", "FAILED", "EXPIRED"]),
  provider: z.string(),
});

export const fundingStatus = fundingRecord.extend({ walletBalance: decimal });
