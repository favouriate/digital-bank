import { formatNaira } from "@/features/wallets/lib/wallet-schema";

describe("formatNaira", () => {
  it("formats the API balance without losing fractional precision", () => {
    expect(formatNaira("10680.1234")).toBe("₦10,680.1234");
  });

  it("keeps balances beyond JavaScript's safe integer range exact", () => {
    expect(formatNaira("9007199254740993.0001")).toBe("₦9,007,199,254,740,993.0001");
  });
});
