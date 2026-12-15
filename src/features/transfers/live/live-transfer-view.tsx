"use client";

import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/ui/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { myWalletOptions } from "@/features/wallets/lib/wallet-queries";
import { formatNaira } from "@/features/wallets/lib/wallet-schema";
import { LiveTransferForm } from "./live-transfer-form";
import { transfersOptions, transferOptions } from "./transfer-queries";

export function LiveTransferView() {
  const userId = useQuery(authSessionOptions).data?.user.id;
  const wallet = useQuery(myWalletOptions(userId));
  const transfers = useInfiniteQuery(transfersOptions(userId));
  const entries = transfers.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Wallet transfers</h1>
      <p className="text-sm text-muted-foreground">Send NGN between OpenPay wallets.</p>
      {wallet.isPending ? <p role="status">Loading your wallet…</p> : wallet.isError ? (
        <div className="space-y-2">
          <p role="alert">Unable to load your wallet.</p>
          <Button variant="outline" onClick={() => void wallet.refetch()}>Try again</Button>
        </div>
      ) : wallet.data?.status === "ACTIVE" && userId ? (
        <LiveTransferForm key={userId} userId={userId} walletId={wallet.data.id} />
      ) : (
        <EmptyState
          title={wallet.data ? "An active wallet is required" : "No wallet yet"}
          description={wallet.data ? "Check your wallet status before sending money." : "Create an NGN wallet to start sending money."}
          action={<Link href="/wallets" className={buttonVariants({ variant: "outline" })}>Open Wallets</Link>}
        />
      )}

      <section className="space-y-3" aria-labelledby="transfer-history">
        <h2 id="transfer-history" className="text-lg font-semibold">Wallet transfer history</h2>
        {transfers.isPending && <p role="status">Loading transfers…</p>}
        {transfers.isError && <div className="space-y-2">
          <p role="alert">Unable to load transfers.</p>
          <Button variant="outline" onClick={() => void (transfers.isFetchNextPageError ? transfers.fetchNextPage() : transfers.refetch())}>Try again</Button>
        </div>}
        {transfers.isSuccess && entries.length === 0 && <EmptyState title="No wallet transfers yet" description="Transfers between OpenPay wallets will appear here." />}
        {entries.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {entries.map((entry) => (
              <li key={entry.id} className="p-3">
                <Link className="flex flex-wrap justify-between gap-2 underline" href={`/transfers/${entry.id}`}>
                  <span className="break-all">{entry.reference}</span>
                  <span>{formatNaira(entry.amount)} · {entry.status.toLowerCase()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {transfers.hasNextPage && !transfers.isFetchNextPageError && (
          <Button variant="outline" disabled={transfers.isFetching} onClick={() => void transfers.fetchNextPage()}>
            {transfers.isFetchingNextPage ? "Loading more…" : "Load more transfers"}
          </Button>
        )}
      </section>
    </section>
  );
}

export function LiveTransferDetail({ id }: { id: string }) {
  const userId = useQuery(authSessionOptions).data?.user.id;
  const transfer = useQuery(transferOptions(userId, id));

  return (
    <section className="space-y-4">
      <Link href="/transfers" className="text-primary underline">Back to wallet transfers</Link>
      <h1 className="text-2xl font-semibold">Transfer details</h1>
      {transfer.isPending ? <p role="status">Loading transfer…</p> : transfer.isError ? (
        <div className="space-y-2">
          <p role="alert">Unable to load this transfer.</p>
          <Button variant="outline" onClick={() => void transfer.refetch()}>Try again</Button>
        </div>
      ) : (
        <dl className="grid gap-3 rounded-lg border p-4 break-all">
          <div><dt>Amount</dt><dd className="font-semibold">{formatNaira(transfer.data.amount)}</dd></div>
          <div><dt>Status</dt><dd>{transfer.data.status.toLowerCase()}</dd></div>
          <div><dt>Reference</dt><dd>{transfer.data.reference}</dd></div>
          <div><dt>Sender wallet</dt><dd>{transfer.data.senderWalletId}</dd></div>
          <div><dt>Recipient wallet</dt><dd>{transfer.data.receiverWalletId}</dd></div>
          <div><dt>Created</dt><dd><time dateTime={transfer.data.createdAt}>
            {new Date(transfer.data.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "UTC" })}
          </time></dd></div>
        </dl>
      )}
    </section>
  );
}
