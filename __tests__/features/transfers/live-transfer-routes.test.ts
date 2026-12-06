/** @jest-environment node */

import { NextRequest } from "next/server";
import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { getSessionAccess } from "@/features/auth/server/session-routes";
import { createTransfer, getTransfer, listTransfers } from "@/features/transfers/live/transfer-routes";
import { submitTransfer } from "@/features/transfers/live/transfer-queries";

jest.mock("@/features/auth/server/auth-upstream", () => ({ openPayFetch: jest.fn() }));
jest.mock("@/features/auth/server/session-routes", () => ({
  allowedOrigin: (request: NextRequest) => request.headers.get("origin") === request.nextUrl.origin,
  getSessionAccess: jest.fn(),
}));

const origin = "http://localhost:3000";
const id = "8edca837-e011-4b58-ad38-d1afa9d8ab89";
const key = "b95e4014-aabf-4b3a-a908-c5304d20d627";
const input = { receiverWalletId: id, amount: "900719925474099.0001" };
const result = { id, senderWalletId: key, ...input, currency: "NGN", status: "COMPLETED", reference: "TRF-1", createdAt: "2026-12-05T10:00:00.000Z" };

function post(amount: unknown = input.amount, requestOrigin: string = origin, idempotencyKey: string = key) {
  return new NextRequest(origin, {
    method: "POST", headers: { origin: requestOrigin, "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ receiverWalletId: id, amount }),
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSessionAccess).mockResolvedValue("server-token");
});

afterEach(() => jest.restoreAllMocks());

it("rejects cross-origin writes, missing keys and malformed amounts before forwarding", async () => {
  expect((await createTransfer(post(input.amount, "https://other.example"))).status).toBe(403);
  expect((await createTransfer(post(1))).status).toBe(400);
  expect((await createTransfer(post("0.9999"))).status).toBe(400);
  expect((await createTransfer(post(input.amount, origin, ""))).status).toBe(400);
  expect(openPayFetch).not.toHaveBeenCalled();
});

it("forwards an identical idempotency key and decimal payload on replay", async () => {
  jest.mocked(openPayFetch).mockImplementation(async () => Response.json(result, { status: 202 }));
  for (let index = 0; index < 2; index++) {
    const response = await createTransfer(post());
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual(result);
  }
  expect(jest.mocked(openPayFetch).mock.calls).toEqual([
    ["/v1/transfers", "POST", input, "server-token", key],
    ["/v1/transfers", "POST", input, "server-token", key],
  ]);
});

it("keeps the browser submission key and body stable after a network error", async () => {
  const fetchSpy = jest.spyOn(globalThis, "fetch")
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce(Response.json(result, { status: 202 }));
  const attempt = { key, input, createdAt: Date.now() };
  await expect(submitTransfer(attempt)).rejects.toThrow("network");
  await expect(submitTransfer(attempt)).resolves.toEqual(result);
  const options = expect.objectContaining({ method: "POST", body: JSON.stringify(input),
    headers: { "Content-Type": "application/json", "Idempotency-Key": key },
  });
  expect(fetchSpy).toHaveBeenNthCalledWith(1, "/api/v1/transfers", options);
  expect(fetchSpy).toHaveBeenNthCalledWith(2, "/api/v1/transfers", options);
});

it("validates pagination and preserves backend not-found responses", async () => {
  jest.mocked(openPayFetch)
    .mockResolvedValueOnce(Response.json({ data: [result], pagination: { hasNextPage: false, nextCursor: null } }))
    .mockResolvedValueOnce(Response.json({}, { status: 404 }));
  expect((await listTransfers(new NextRequest(origin + "/?cursor=invalid"))).status).toBe(400);
  expect((await listTransfers(new NextRequest(origin + "/?cursor=" + id))).status).toBe(200);
  expect((await getTransfer(new NextRequest(origin), { params: Promise.resolve({ id }) })).status).toBe(404);
  expect(openPayFetch).toHaveBeenNthCalledWith(1, `/v1/transfers?limit=20&cursor=${id}`, "GET", undefined, "server-token", undefined);
});
