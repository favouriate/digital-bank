import { infiniteQueryOptions, queryOptions, skipToken } from "@tanstack/react-query";
import { z } from "zod";
import { ledgerSchema, walletSchema } from "./wallet-schema";

export class WalletError extends Error {
  constructor(public readonly status: number) {
    super(status === 401 ? "Your session has expired. Sign in again to continue."
      : status === 404 ? "This wallet is unavailable."
      : status === 409 ? "You already have a wallet. Refresh to see it."
      : status === 429 ? "Too many requests. Please try again shortly."
      : "The wallet service is unavailable. Please try again.");
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal, body?: object) {
  const response = await fetch(`/api/v1/wallets${path}`, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new WalletError(response.status);
  return schema.parse(await response.json());
}

function retryRead(failures: number, error: Error) {
  return failures < 1 && (!(error instanceof WalletError) || error.status >= 500);
}

export function myWalletOptions(userId: string | undefined) {
  return queryOptions({
    queryKey: ["wallets", userId, "me"],
    queryFn: userId ? ({ signal }) => request("/me", walletSchema.nullable(), signal) : skipToken,
    retry: retryRead,
  });
}

export function walletOptions(userId: string | undefined, id: string) {
  return queryOptions({
    queryKey: ["wallets", userId, id],
    queryFn: userId ? ({ signal }) => request(`/${encodeURIComponent(id)}`, walletSchema, signal) : skipToken,
    retry: retryRead,
  });
}

export function walletLedgerOptions(userId: string | undefined, id: string, enabled: boolean) {
  return infiniteQueryOptions({
    queryKey: ["wallets", userId, id, "ledger"],
    enabled: enabled && Boolean(userId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const query = pageParam ? `?${new URLSearchParams({ cursor: pageParam })}` : "";
      return request(`/${encodeURIComponent(id)}/ledger${query}`, ledgerSchema, signal);
    },
    getNextPageParam: ({ pagination }) => pagination.hasNextPage ? pagination.nextCursor : undefined,
    retry: retryRead,
  });
}

export function createNairaWallet() {
  return request("", walletSchema, AbortSignal.timeout(25_000), { currency: "NGN" });
}
