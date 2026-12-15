import type { Metadata } from "next";
import Link from "next/link";
import { WalletActivity } from "@/features/wallets/components/wallet-activity";

export const metadata: Metadata = { title: "Transactions" };

export default async function TransactionsPage({ searchParams }: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const creditsOnly = (await searchParams).type === "receive";
  return (
    <section className="space-y-4" aria-labelledby="wallet-activity-heading">
      <h1 id="wallet-activity-heading" className="text-2xl font-semibold">{creditsOnly ? "Incoming transactions" : "Transactions"}</h1>
      {creditsOnly && <Link href="/transactions" className="text-sm font-medium text-primary underline">View all transactions</Link>}
      <WalletActivity creditsOnly={creditsOnly} />
    </section>
  );
}
