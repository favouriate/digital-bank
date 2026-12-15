import type { Metadata } from "next";
import { WalletActivity } from "@/features/wallets/components/wallet-activity";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return (
    <section className="space-y-4" aria-labelledby="wallet-activity-heading">
      <h1 id="wallet-activity-heading" className="text-2xl font-semibold">Activity</h1>
      <WalletActivity />
    </section>
  );
}
