"use client";

import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { WalletError, walletLedgerOptions, walletOptions } from "../lib/wallet-queries";
import { formatNaira } from "../lib/wallet-schema";

export function WalletDetail({ id }: { id: string }) {
  const userId = useQuery(authSessionOptions).data?.user.id;
  const wallet = useQuery(walletOptions(userId, id));
  const ledger = useInfiniteQuery(walletLedgerOptions(userId, id, wallet.isSuccess));
  const entries = ledger.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <section className="space-y-4" aria-labelledby="wallet-detail-heading">
      <Link href="/wallets" className="text-sm font-medium text-primary underline">Back to my wallet</Link>
      <h1 id="wallet-detail-heading" className="text-2xl font-semibold">Wallet details</h1>
      {wallet.isPending ? <p role="status">Loading wallet…</p> : wallet.isError ? (
        <div className="space-y-2">
          <p role="alert">{wallet.error instanceof WalletError ? wallet.error.message : "Unable to load this wallet."}</p>
          <Button variant="outline" onClick={() => void wallet.refetch()}>Try again</Button>
        </div>
      ) : (
        <>
          <p className="break-all text-xl font-semibold tabular-nums">{formatNaira(wallet.data.balance)}</p>
          <p className="text-sm text-muted-foreground">Status: {wallet.data.status.toLowerCase()}</p>
          <p className="break-all text-sm text-muted-foreground">Wallet ID: {wallet.data.id}</p>
          <h2 className="text-lg font-semibold">Wallet ledger</h2>
          {ledger.isPending && <p role="status">Loading ledger…</p>}
          {ledger.isError && <div className="space-y-2">
            <p role="alert">Unable to load ledger entries.</p>
            <Button variant="outline" onClick={() => void (ledger.isFetchNextPageError ? ledger.fetchNextPage() : ledger.refetch())}>Try again</Button>
          </div>}
          {ledger.isSuccess && entries.length === 0 && <EmptyState title="No ledger entries yet" description="Completed activity for this wallet will appear here." />}
          {entries.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex flex-wrap justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium">{entry.description || (entry.direction === "CREDIT" ? "Credit" : "Debit")}</p>
                    <p className="break-all text-sm text-muted-foreground">{entry.reference}</p>
                    <time className="text-sm text-muted-foreground" dateTime={entry.createdAt}>
                      {new Date(entry.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "UTC" })}
                    </time>
                  </div>
                  <p className="break-all font-medium tabular-nums">
                    {entry.direction === "DEBIT" ? "−" : "+"}{formatNaira(entry.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {ledger.hasNextPage && !ledger.isFetchNextPageError && (
            <Button variant="outline" disabled={ledger.isFetching} onClick={() => void ledger.fetchNextPage()}>
              {ledger.isFetchingNextPage ? "Loading more…" : "Load more entries"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
