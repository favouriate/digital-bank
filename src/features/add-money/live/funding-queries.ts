import { queryOptions, skipToken } from "@tanstack/react-query";
import { z } from "zod";
import { fundingRecord, fundingStatus } from "./funding-contract";

export class FundingError extends Error {
  constructor(public readonly status: number) {
    super(status === 401 ? "Sign in again to use funding."
      : status === 404 ? "The wallet or funding reference is unavailable."
      : status === 400 ? "The amount or wallet is ineligible for funding."
      : status === 409 ? "This funding request is no longer pending."
      : status === 429 ? "Too many requests. Please try again shortly."
      : "The funding service is unavailable.");
  }
}

async function request<T>(
  path: string, method: "GET" | "POST", schema: z.ZodType<T>, signal?: AbortSignal, body?: object,
) {
  const response = await fetch(`/api/v1/funding/${path}`, {
    method,
    signal,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new FundingError(response.status);
  return schema.parse(await response.json());
}

export function initiateFunding(amount: string) {
  return request("initiate", "POST", fundingRecord, AbortSignal.timeout(25_000), { amount });
}

export function confirmSimulatedFunding(reference: string) {
  return request(`${encodeURIComponent(reference)}/simulate-confirm`, "POST", fundingRecord, AbortSignal.timeout(25_000));
}

export function fundingStatusOptions(userId: string | undefined, reference: string) {
  return queryOptions({
    queryKey: ["funding", userId, reference],
    queryFn: userId ? ({ signal }) => request(encodeURIComponent(reference), "GET", fundingStatus, signal) : skipToken,
    retry: (count, error) => count < 1 && (!(error instanceof FundingError) || error.status >= 500),
    refetchInterval: (query) => query.state.status === "success" && query.state.data?.status === "PENDING" ? 10_000 : false,
  });
}
