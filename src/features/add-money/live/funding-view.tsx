"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { EmptyState } from "@/components/ui/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SuccessScreen } from "@/components/ui/success-screen";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { myWalletOptions } from "@/features/wallets/lib/wallet-queries";
import { formatNaira } from "@/features/wallets/lib/wallet-schema";
import { fundingAmount } from "./funding-contract";
import { confirmSimulatedFunding, FundingError, fundingStatusOptions, initiateFunding } from "./funding-queries";

export function FundingView() {
  const router = useRouter();
  const userId = useQuery(authSessionOptions).data?.user.id;
  const wallet = useQuery(myWalletOptions(userId));
  const initiating = useRef(false);
  const [amountError, setAmountError] = useState("");
  const [referenceError, setReferenceError] = useState("");
  const initiation = useMutation({
    mutationFn: initiateFunding,
    retry: false,
    onSuccess: ({ reference }) => router.push(`/add-money/${reference}`),
  });
  const unknownOutcome = initiation.isError &&
    (!(initiation.error instanceof FundingError) || initiation.error.status >= 500);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (initiating.current || initiation.isSuccess || unknownOutcome || wallet.data?.status !== "ACTIVE") return;
    const amount = fundingAmount.safeParse(String(new FormData(event.currentTarget).get("amount") ?? "").trim());
    setAmountError(amount.success ? "" : "Enter ₦1 to ₦10,000,000 with up to four decimal places.");
    if (!amount.success) return;
    initiating.current = true;
    initiation.mutate(amount.data, { onSettled: () => { initiating.current = false; } });
  }

  function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reference = z.uuid().safeParse(String(new FormData(event.currentTarget).get("reference") ?? "").trim());
    setReferenceError(reference.success ? "" : "Enter a valid funding reference.");
    if (reference.success) router.push(`/add-money/${reference.data}`);
  }

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Add money</h1>
      <p className="text-sm text-muted-foreground">
        The current funding provider is simulated. This flow does not collect real payments.
      </p>
      {wallet.isPending ? <p role="status">Loading your wallet…</p> : wallet.isError ? (
        <div className="space-y-2">
          <p role="alert">Unable to check your wallet.</p>
          <Button variant="outline" onClick={() => void wallet.refetch()}>Try again</Button>
        </div>
      ) : wallet.data?.status === "ACTIVE" ? (
        <form className="space-y-3 rounded-lg border p-4" onSubmit={start}>
          <Label htmlFor="funding-amount">Amount (NGN)</Label>
          <Input id="funding-amount" name="amount" inputMode="decimal" required
            aria-invalid={Boolean(amountError)} aria-describedby={amountError ? "funding-amount-error" : undefined} />
          {amountError && <p id="funding-amount-error" role="alert">{amountError}</p>}
          {initiation.isError && <p role="alert">
            {unknownOutcome ? "The funding request could not be confirmed. Check its status if you have a reference before starting another request." : initiation.error.message}
          </p>}
          <Button type="submit" disabled={initiation.isPending || initiation.isSuccess || unknownOutcome}>
            {initiation.isPending ? "Starting funding…" : "Start funding"}
          </Button>
        </form>
      ) : (
        <EmptyState
          title={wallet.data ? "An active wallet is required" : "No wallet yet"}
          description={wallet.data ? "Check your wallet status before adding money." : "Create an NGN wallet to add money."}
          action={<Link href="/wallets" className={buttonVariants({ variant: "outline" })}>Open Wallets</Link>}
        />
      )}
      <form className="space-y-3 rounded-lg border p-4" onSubmit={track}>
        <Label htmlFor="funding-reference">Track a funding reference</Label>
        <Input id="funding-reference" name="reference" required autoComplete="off"
          aria-invalid={Boolean(referenceError)} aria-describedby={referenceError ? "funding-reference-error" : undefined} />
        {referenceError && <p id="funding-reference-error" role="alert">{referenceError}</p>}
        <Button type="submit" variant="outline">Check status</Button>
      </form>
    </section>
  );
}

export function FundingStatusView({ reference }: { reference: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const userId = useQuery(authSessionOptions).data?.user.id;
  const status = useQuery(fundingStatusOptions(userId, reference));
  const state = status.data?.status;
  const simulation = useMutation({
    mutationFn: () => confirmSimulatedFunding(reference),
    retry: false,
    onSettled: () => status.refetch(),
  });

  useEffect(() => {
    if (userId && state === "COMPLETED") {
      void client.invalidateQueries({ queryKey: ["wallets", userId] });
    }
  }, [client, userId, state]);

  const dashboard = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!userId) throw new Error("Sign in again to check your balance.");
      const walletQuery = myWalletOptions(userId);
      await client.invalidateQueries({
        queryKey: walletQuery.queryKey,
        exact: true,
        refetchType: "none",
      });
      const wallet = await client.fetchQuery(walletQuery);
      if (!wallet || client.getQueryData(authSessionOptions.queryKey)?.user.id !== userId) {
        throw new Error("Unable to verify the wallet balance.");
      }
    },
    onSuccess: () => router.replace("/dashboard"),
  });

  if (state === "COMPLETED") {
    return (
      <SuccessScreen
        title="Successful"
        description="Your wallet has been funded successfully."
        actionLabel="Back to Dashboard"
        onAction={() => dashboard.mutate()}
        pending={dashboard.isPending}
        error={dashboard.isError ? "Funding succeeded, but we couldn’t refresh your balance. Please try again." : undefined}
      />
    );
  }

  return (
    <section className="space-y-4">
      <Link href="/add-money" className="text-primary underline">Back to Add money</Link>
      <h1 className="text-2xl font-semibold">Funding status</h1>
      <p className="break-all text-sm text-muted-foreground">Reference: {reference}</p>
      {status.isPending && <p role="status">Loading funding status…</p>}
      {status.isError && <p role="alert">{status.error instanceof FundingError ? status.error.message : "Unable to check funding status."}</p>}
      {status.data && (
        <dl className="space-y-3 rounded-lg border p-4">
          <div><dt>Amount</dt><dd>{formatNaira(status.data.amount)}</dd></div>
          <div><dt>Status</dt><dd role="status" className="capitalize">{status.data.status.toLowerCase()}</dd></div>
          <div><dt>Wallet balance</dt><dd>{formatNaira(status.data.walletBalance)}</dd></div>
        </dl>
      )}
      <Button variant="outline" disabled={status.isFetching || simulation.isPending} onClick={() => void status.refetch()}>
        Refresh status
      </Button>
      <div className="space-y-2 rounded-lg border p-4">
        <Button
          disabled={state !== "PENDING" || status.isFetching || simulation.isPending}
          aria-busy={simulation.isPending}
          onClick={() => simulation.mutate()}
        >
          Simulate Sandbox Payment
        </Button>
        <p className="text-sm text-muted-foreground">
          Development Sandbox: This simulates a successful payment provider webhook. In production, Paystack/Stripe would handle this automatically.
        </p>
        {simulation.isError && (
          <div className="fixed inset-x-4 bottom-20 z-50 flex items-center justify-between gap-3 rounded-lg border bg-popover p-3 shadow-lg sm:right-4 sm:bottom-4 sm:left-auto sm:max-w-sm">
            <p role="alert" className="text-sm text-destructive">
              {simulation.error instanceof FundingError && simulation.error.status === 404
                ? "Sandbox mode is disabled in this environment."
                : "Unable to confirm the sandbox payment. Check funding status."}
            </p>
            <Button type="button" size="sm" variant="ghost" onClick={() => simulation.reset()}>
              Dismiss
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
