"use client";

import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { myWalletOptions, walletLedgerOptions } from "../lib/wallet-queries";
import { formatNaira } from "../lib/wallet-schema";

export function WalletActivity({ compact = false, creditsOnly = false }: { compact?: boolean; creditsOnly?: boolean }) {
  const userId = useQuery(authSessionOptions).data?.user.id;
  const wallet = useQuery(myWalletOptions(userId));
  const walletId = wallet.data?.id;
  const ledger = useInfiniteQuery(walletLedgerOptions(userId, walletId ?? "", Boolean(walletId)));
  const entries = ledger.data?.pages.flatMap((page) => page.data) ?? [];
  const matchingEntries = creditsOnly ? entries.filter((entry) => entry.direction === "CREDIT") : entries;
  const visibleEntries = compact ? matchingEntries.slice(0, 5) : matchingEntries;

  if (wallet.isError && !wallet.data) {
    return <div className="space-y-2">
      <p role="alert">Unable to load your wallet activity.</p>
      <Button variant="outline" onClick={() => void wallet.refetch()}>Try again</Button>
    </div>;
  }

  if (wallet.isSuccess && wallet.data === null) {
    return <EmptyState title="No wallet yet" description="Open a wallet to start sending and receiving money."
      action={<Link href="/wallets" className={buttonVariants({ variant: "outline" })}>Open Wallets</Link>} />;
  }

  if (!walletId || ledger.isPending) {
    return <p role="status" className="text-sm text-muted-foreground">Loading wallet activity…</p>;
  }

  return (
    <div className="space-y-3">
      {ledger.isError && <div className="space-y-2">
        <p role="alert">{ledger.isFetchNextPageError ? "Unable to load more activity." : "Unable to refresh wallet activity."}</p>
        <Button variant="outline" disabled={ledger.isFetching}
          onClick={() => void (ledger.isFetchNextPageError ? ledger.fetchNextPage() : ledger.refetch())}>Try again</Button>
      </div>}
      {ledger.isSuccess && visibleEntries.length === 0 && (
        <EmptyState
          title={ledger.hasNextPage ? "No matches in these entries" : creditsOnly ? "No incoming transactions yet" : "No transactions yet"}
          description={ledger.hasNextPage ? "Load older entries to continue looking." : "Completed wallet deposits and transfers will appear here."}
          action={!ledger.hasNextPage && <Link href="/add-money" className={buttonVariants({ variant: "outline" })}>Add money</Link>}
        />
      )}
      {visibleEntries.length > 0 && <ul className="divide-y rounded-lg border">
        {visibleEntries.map((entry) => (
          <li key={entry.id} className="flex flex-wrap justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="break-words font-medium">{entry.description || (entry.direction === "CREDIT" ? "Credit" : "Debit")}</p>
              {!compact && <p className="break-all text-sm text-muted-foreground">{entry.reference}</p>}
              <time className="text-sm text-muted-foreground" dateTime={entry.createdAt}>
                {new Date(entry.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "UTC" })}
              </time>
            </div>
            <p className="break-all font-medium tabular-nums">
              {entry.direction === "DEBIT" ? "−" : "+"}{formatNaira(entry.amount)}
            </p>
          </li>
        ))}
      </ul>}
      {!compact && ledger.hasNextPage && !ledger.isFetchNextPageError && (
        <Button variant="outline" disabled={ledger.isFetching} onClick={() => void ledger.fetchNextPage()}>
          {ledger.isFetchingNextPage ? "Loading more…" : "Load more transactions"}
        </Button>
      )}
    </div>
  );
}
