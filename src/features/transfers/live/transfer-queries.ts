import { infiniteQueryOptions, queryOptions, skipToken } from "@tanstack/react-query";
import { z } from "zod";
import { transferPage, transferRecord, type TransferAttempt } from "./transfer-contract";

export class TransferApiError extends Error {
  constructor(public readonly status: number) {
    super(status === 401 ? "Sign in again, then retry this transfer."
      : status === 403 ? "This request was denied."
      : status === 400 ? "The API rejected this transfer. Check the wallet, amount, and available balance."
      : status === 404 ? "The requested wallet or transfer could not be found."
      : status === 409 ? "The transfer is still processing or the request conflicts. Check history before retrying."
      : status === 429 ? "Too many requests. Wait before retrying."
      : "The transfer service is unavailable.");
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal, attempt?: TransferAttempt) {
  const response = await fetch(`/api/v1/transfers${path}`, {
    method: attempt ? "POST" : "GET",
    cache: "no-store",
    signal,
    headers: attempt ? { "Content-Type": "application/json", "Idempotency-Key": attempt.key } : undefined,
    body: attempt ? JSON.stringify(attempt.input) : undefined,
  });
  if (!response.ok) throw new TransferApiError(response.status);
  return schema.parse(await response.json());
}

function retryRead(tries: number, error: Error) {
  return tries < 1 && (!(error instanceof TransferApiError) || error.status >= 500);
}

export function transfersOptions(userId: string | undefined) {
  return infiniteQueryOptions({
    queryKey: ["live-transfers", userId, "list"],
    enabled: Boolean(userId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => request(
      pageParam ? `?${new URLSearchParams({ cursor: pageParam })}` : "",
      transferPage, signal,
    ),
    getNextPageParam: ({ pagination }) => pagination.hasNextPage ? pagination.nextCursor : undefined,
    retry: retryRead,
  });
}

export function transferOptions(userId: string | undefined, id: string) {
  return queryOptions({
    queryKey: ["live-transfers", userId, id],
    queryFn: userId ? ({ signal }) => request(`/${encodeURIComponent(id)}`, transferRecord, signal) : skipToken,
    retry: retryRead,
  });
}

export function submitTransfer(attempt: TransferAttempt) {
  return request("", transferRecord, AbortSignal.timeout(25_000), attempt);
}
