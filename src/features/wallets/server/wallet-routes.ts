import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { allowedOrigin, getSessionAccess } from "@/features/auth/server/session-routes";
import { ledgerSchema, walletSchema } from "../lib/wallet-schema";

function json(body: object | null, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function walletRequest<T>(
  request: NextRequest,
  path: string,
  schema: z.ZodType<T>,
  body?: object,
) {
  try {
    const access = await getSessionAccess(request);
    if (!access) return json({}, 401);
    const response = await openPayFetch(path, body ? "POST" : "GET", body, access);
    if (!response.ok) {
      return json({}, [400, 401, 403, 404, 409, 429].includes(response.status) ? response.status : 502);
    }

    // Some HTTP adapters send an empty 200 body for a null wallet.
    const raw = await response.text();
    const wallet = schema.safeParse(raw === "" ? null : JSON.parse(raw));
    if (!wallet.success) return json({}, 502);
    return NextResponse.json(wallet.data, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return json({}, 503);
  }
}

const walletId = z.uuid();

export function getMyWallet(request: NextRequest) {
  return walletRequest(request, "/v1/wallets/me", walletSchema.nullable());
}

export async function createWallet(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const body = z.strictObject({ currency: z.literal("NGN") })
      .safeParse(await request.json().catch(() => null));
    if (!body.success) return json({}, 400);
    return walletRequest(request, "/v1/wallets", walletSchema, body.data);
  } catch {
    return json({}, 503);
  }
}

type WalletParams = { params: Promise<{ id: string }> };

export async function getWallet(request: NextRequest, { params }: WalletParams) {
  const id = walletId.safeParse((await params).id);
  if (!id.success) return json({}, 400);
  return walletRequest(request, `/v1/wallets/${id.data}`, walletSchema);
}

export async function getWalletLedger(request: NextRequest, { params }: WalletParams) {
  const id = walletId.safeParse((await params).id);
  const cursor = walletId.optional().safeParse(request.nextUrl.searchParams.get("cursor") ?? undefined);
  if (!id.success || !cursor.success) return json({}, 400);
  const query = new URLSearchParams({ limit: "20" });
  if (cursor.data) query.set("cursor", cursor.data);
  return walletRequest(request, `/v1/wallets/${id.data}/ledger?${query}`, ledgerSchema);
}
