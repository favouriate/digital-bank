/** @jest-environment node */

import { NextRequest } from "next/server";
import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { getSessionAccess } from "@/features/auth/server/session-routes";
import { formatNaira } from "@/features/wallets/lib/wallet-schema";
import { createWallet, getMyWallet, getWallet, getWalletLedger } from "@/features/wallets/server/wallet-routes";

jest.mock("@/features/auth/server/auth-upstream", () => ({ openPayFetch: jest.fn() }));
jest.mock("@/features/auth/server/session-routes", () => ({
  allowedOrigin: (request: NextRequest) => request.headers.get("origin") === request.nextUrl.origin,
  getSessionAccess: jest.fn(),
}));

const origin = "http://localhost:3000";
const id = "8edca837-e011-4b58-ad38-d1afa9d8ab89";
const wallet = { id, currency: "NGN", status: "ACTIVE", balance: "1000.0001", createdAt: "2026-12-05T10:00:00.000Z" };
const params = { params: Promise.resolve({ id }) };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSessionAccess).mockResolvedValue("server-token");
});

it("rejects unauthenticated reads without forwarding the request", async () => {
  jest.mocked(getSessionAccess).mockResolvedValue(null);
  const result = await getMyWallet(new NextRequest(origin));
  expect(result.status).toBe(401);
  expect(openPayFetch).not.toHaveBeenCalled();
});

it("handles an empty successful response for an account with no wallet", async () => {
  jest.mocked(openPayFetch).mockResolvedValue(new Response(null));
  const result = await getMyWallet(new NextRequest(origin));
  expect(await result.json()).toBeNull();
  expect(result.headers.get("cache-control")).toBe("no-store");
});

it("creates only an NGN wallet from a same-origin request", async () => {
  jest.mocked(openPayFetch).mockResolvedValue(Response.json(wallet, { status: 201 }));
  const post = (currency: string, from: string) => new NextRequest(origin, {
    method: "POST", body: JSON.stringify({ currency }), headers: { origin: from },
  });
  expect((await createWallet(post("NGN", "https://other.example"))).status).toBe(403);
  expect((await createWallet(post("USD", origin))).status).toBe(400);
  const created = await createWallet(post("NGN", origin));
  expect(created.status).toBe(201);
  expect(await created.json()).toEqual(wallet);
  expect(openPayFetch).toHaveBeenCalledTimes(1);
  expect(openPayFetch).toHaveBeenCalledWith("/v1/wallets", "POST", { currency: "NGN" }, "server-token");
});

it("preserves the backend ownership response and forwards only validated ledger cursors", async () => {
  jest.mocked(openPayFetch)
    .mockResolvedValueOnce(Response.json({}, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ data: [], pagination: { hasNextPage: false, nextCursor: null } }));
  expect((await getWallet(new NextRequest(origin), params)).status).toBe(404);
  expect((await getWalletLedger(new NextRequest(origin + "/?cursor=invalid"), params)).status).toBe(400);
  expect((await getWalletLedger(new NextRequest(origin + "/?cursor=" + id), params)).status).toBe(200);
  expect(openPayFetch).toHaveBeenNthCalledWith(2, `/v1/wallets/${id}/ledger?limit=20&cursor=${id}`, "GET", undefined, "server-token");
});

it("formats a balance without converting its decimal string to a floating-point number", () => {
  expect(formatNaira("9007199254740993.0001")).toBe("₦9,007,199,254,740,993.0001");
});
