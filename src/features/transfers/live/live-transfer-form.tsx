"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNaira } from "@/features/wallets/lib/wallet-schema";
import { readTransferAttempt, retryWindowMs, saveTransferAttempt } from "./transfer-attempt";
import { transferInput, type TransferAttempt } from "./transfer-contract";
import { submitTransfer, TransferApiError, transferOptions } from "./transfer-queries";

export function LiveTransferForm({ userId, walletId }: { userId: string; walletId: string }) {
  const client = useQueryClient();
  const submitting = useRef(false);
  const [persisted] = useState(() => {
    try { return { attempt: readTransferAttempt(window.sessionStorage, userId), available: true }; }
    catch { return { attempt: null, available: false }; }
  });
  const [attempt, setAttempt] = useState(persisted.attempt);
  const [draft, setDraft] = useState<TransferAttempt["input"] | null>(null);
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [retryExpired, setRetryExpired] = useState(() => Boolean(
    persisted.attempt && Date.now() - persisted.attempt.createdAt >= retryWindowMs,
  ));
  const transfer = useMutation({
    mutationFn: submitTransfer,
    retry: false,
    onSuccess: (result) => {
      client.setQueryData(transferOptions(userId, result.id).queryKey, result);
      void client.invalidateQueries({ queryKey: ["live-transfers", userId, "list"] });
      void client.invalidateQueries({ queryKey: ["wallets", userId] });
    },
  });

  function save(next: TransferAttempt | null) {
    try {
      saveTransferAttempt(window.sessionStorage, userId, next);
      setAttempt(next);
      return true;
    } catch {
      setError("Unable to update the saved transfer. Check your transfer history before trying again.");
      return false;
    }
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = transferInput.safeParse({
      receiverWalletId: String(fields.get("wallet") ?? "").trim(),
      amount: String(fields.get("amount") ?? "").trim(),
    });
    transfer.reset();
    setError("");
    if (!next.success || next.data.receiverWalletId.toLowerCase() === walletId.toLowerCase()) {
      setError("Enter another wallet’s ID and an amount of at least ₦1 with up to four decimal places.");
      return;
    }
    setDraft(next.data);
  }

  async function send(input: TransferAttempt["input"]) {
    if (submitting.current) return;
    setError("");
    const request = attempt ?? { key: crypto.randomUUID(), input, createdAt: Date.now() };
    if (Date.now() - request.createdAt >= retryWindowMs) {
      setRetryExpired(true);
      setError("The safe retry window has ended. Check transfer history before starting another transfer.");
      return;
    }
    if (!save(request)) return;
    submitting.current = true;
    setDraft(null);
    try {
      await transfer.mutateAsync(request);
      save(null);
    } catch (failure) {
      if (failure instanceof TransferApiError && [400, 403, 404].includes(failure.status) && !attempt) {
        if (save(null)) setError(failure.message);
      } else {
        const message = failure instanceof TransferApiError ? failure.message : "The transfer outcome is unknown.";
        setError(`${message} Check history or retry the same transfer below.`);
      }
      void client.invalidateQueries({ queryKey: ["live-transfers", userId, "list"] });
    } finally {
      submitting.current = false;
    }
  }

  const reviewInput = attempt?.input ?? draft;
  const [whole, fraction = ""] = reviewInput?.amount.split(".") ?? [];

  return (
    <section className="space-y-4 rounded-lg border p-4" aria-labelledby="send-ngn">
      <h2 id="send-ngn" className="text-lg font-semibold">Send NGN to a wallet</h2>
      {!persisted.available && <p role="alert">Enable session storage to send money with safe retries.</p>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {transfer.isSuccess && <p role="status">
        Transfer status: {transfer.data.status.toLowerCase()}.{" "}
        <Link className="text-primary underline" href={`/transfers/${transfer.data.id}`}>View transfer</Link>
      </p>}
      {reviewInput ? (
        <div className="space-y-3">
          <p>{attempt ? "Saved transfer" : "Review your transfer"}</p>
          <p className="break-all">{formatNaira(`${whole}.${fraction.padEnd(4, "0")}`)}</p>
          <p className="break-all text-sm text-muted-foreground">Recipient wallet: {reviewInput.receiverWalletId}</p>
          {attempt && retryExpired ? (
            <>
              <p>Retry is no longer available. Review the history below before starting another transfer.</p>
              {confirmDiscard ? (
                <Button variant="destructive" onClick={() => {
                  if (save(null)) { setConfirmDiscard(false); setRetryExpired(false); setError(""); }
                }}>I checked history. Clear saved transfer</Button>
              ) : <Button variant="outline" onClick={() => setConfirmDiscard(true)}>Clear expired retry</Button>}
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              {!attempt && <Button variant="outline" onClick={() => setDraft(null)}>Back</Button>}
              <Button disabled={transfer.isPending || transfer.isSuccess} onClick={() => void send(reviewInput)}>
                {transfer.isPending ? "Sending…" : attempt ? "Retry same transfer" : "Confirm transfer"}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <form className="space-y-3" onSubmit={review}>
          <div className="space-y-1">
            <Label htmlFor="recipient-wallet">Recipient wallet ID</Label>
            <Input id="recipient-wallet" name="wallet" required autoComplete="off" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="transfer-naira">Amount (NGN)</Label>
            <Input id="transfer-naira" name="amount" inputMode="decimal" required />
          </div>
          <Button type="submit" disabled={!persisted.available || transfer.isPending}>Review transfer</Button>
        </form>
      )}
    </section>
  );
}
