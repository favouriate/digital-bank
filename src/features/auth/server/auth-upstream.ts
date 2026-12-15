import { z } from "zod";

import { authUserSchema } from "../lib/auth-api";
import { tokensSchema } from "./session-store";

export const upstreamSessionSchema = z.object({
  user: authUserSchema,
  tokens: tokensSchema,
});

export function authUpstream(action: "register" | "login" | "refresh" | "logout" | "logout-all" | "me", body?: object, token?: string) {
  return openPayFetch(`/v1/auth/${action}`, action === "me" ? "GET" : "POST", body, token);
}

export function openPayFetch(path: string, method: "GET" | "POST", body?: object, token?: string, idempotencyKey?: string) {
  const configured = process.env.OPENPAY_API_URL?.trim();
  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("OPENPAY_API_URL is required.");
  }
  const origin = new URL(configured || "http://localhost:3000");
  if (!["https:", "http:"].includes(origin.protocol) || origin.href !== `${origin.origin}/`) {
    throw new Error("OPENPAY_API_URL must be an HTTP(S) origin.");
  }
  return fetch(new URL(path, origin), {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
}
