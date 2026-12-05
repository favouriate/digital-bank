"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { createNairaWallet, myWalletOptions, WalletError, walletOptions } from "../lib/wallet-queries";
import { formatNaira } from "../lib/wallet-schema";

export function WalletView() {
  const queryClient = useQueryClient();
  const userId = useQuery(authSessionOptions).data?.user.id;
  const options = myWalletOptions(userId);
  const wallet = useQuery(options);
  const creation = useMutation({
    mutationFn: createNairaWallet,
    retry: false,
    onSuccess: (created) => {
      queryClient.setQueryData(options.queryKey, created);
      void queryClient.invalidateQueries({ queryKey: walletOptions(userId, created.id).queryKey });
    },
    onError: (error) => {
      if (error instanceof WalletError && error.status === 409) void wallet.refetch();
    },
  });

  return (
    <section className="space-y-4" aria-labelledby="wallet-heading">
      <h1 id="wallet-heading" className="text-2xl font-semibold">My wallet</h1>
      {wallet.isPending ? <p role="status">Loading your wallet…</p> : wallet.isError ? (
        <div className="space-y-2">
          <p role="alert">{wallet.error instanceof WalletError ? wallet.error.message : "Unable to load your wallet."}</p>
          <Button variant="outline" onClick={() => void wallet.refetch()}>Try again</Button>
        </div>
      ) : wallet.data ? (
        <Card>
          <CardHeader>
            <CardTitle>NGN wallet</CardTitle>
            <CardDescription>{wallet.data.status.toLowerCase()}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="break-all text-2xl font-semibold tabular-nums">{formatNaira(wallet.data.balance)}</p>
            <Link className="text-sm font-medium text-primary underline" href={`/wallets/${wallet.data.id}`}>
              View wallet details and ledger
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Create your NGN wallet</CardTitle>
            <CardDescription>Your balance and ledger will appear here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {creation.isError && <p role="alert" className="text-destructive">
              {creation.error instanceof WalletError ? creation.error.message : "Unable to confirm wallet creation. Refresh before trying again."}
            </p>}
            <Button disabled={!userId || creation.isPending} onClick={() => creation.mutate()}>
              {creation.isPending ? "Creating wallet…" : "Create NGN wallet"}
            </Button>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
