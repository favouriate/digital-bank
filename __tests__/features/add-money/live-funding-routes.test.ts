/** @jest-environment node */

import { NextRequest } from "next/server";
import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { getSessionAccess } from "@/features/auth/server/session-routes";
import { getFundingStatus, initiateFunding, simulateFundingConfirmation } from "@/features/add-money/live/funding-routes";

jest.mock("@/features/auth/server/auth-upstream", () => ({ openPayFetch: jest.fn() }));
jest.mock("@/features/auth/server/session-routes", () => ({
  allowedOrigin: (request: NextRequest) => request.headers.get("origin") === request.nextUrl.origin,
  getSessionAccess: jest.fn(),
}));

const origin = "http://localhost:3000";
const reference = "8edca837-e011-4b58-ad38-d1afa9d8ab89";
const params = { params: Promise.resolve({ reference }) };
const record = { reference, amount: "100.1234", currency: "NGN", status: "PENDING", provider: "SIMULATED" };

function post(body?: unknown, requestOrigin = origin) {
  return new NextRequest(origin, {
    method: "POST", headers: { origin: requestOrigin },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSessionAccess).mockResolvedValue("server-token");
});
afterEach(() => jest.restoreAllMocks());

it("validates origin, amount type and supported range before initiating", async () => {
  expect((await initiateFunding(post({ amount: "1" }, "https://other.example"))).status).toBe(403);
  for (const amount of [100, "0.9999", "10000000.0001", "invalid", "1.11111"]) {
    expect((await initiateFunding(post({ amount }))).status).toBe(400);
  }
  expect(openPayFetch).not.toHaveBeenCalled();
});

it("forwards an authenticated initiation without rounding the amount", async () => {
  jest.mocked(openPayFetch).mockResolvedValue(Response.json(record, { status: 201 }));
  const response = await initiateFunding(post({ amount: "100.1234" }));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual(record);
  expect(openPayFetch).toHaveBeenCalledWith("/v1/funding/initiate", "POST", { amount: "100.1234" }, "server-token");
});

it("requires authentication and reads the backend wallet balance by reference", async () => {
  jest.mocked(getSessionAccess).mockResolvedValueOnce(null);
  const request = new NextRequest(origin);
  expect((await getFundingStatus(request, params)).status).toBe(401);
  expect(openPayFetch).not.toHaveBeenCalled();
  const completed = { ...record, status: "COMPLETED", walletBalance: "100.1234" };
  jest.mocked(openPayFetch).mockResolvedValue(Response.json(completed));
  const response = await getFundingStatus(request, params);
  expect(await response.json()).toEqual(completed);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(openPayFetch).toHaveBeenCalledWith(`/v1/funding/${reference}`, "GET", undefined, "server-token");
});

it("blocks simulation in production and forwards it only in development", async () => {
  const env = jest.replaceProperty(process, "env", { ...process.env, NODE_ENV: "production" });
  expect((await simulateFundingConfirmation(post(), params)).status).toBe(404);
  expect(openPayFetch).not.toHaveBeenCalled();
  env.replaceValue({ ...process.env, NODE_ENV: "development" });
  expect((await simulateFundingConfirmation(post(undefined, "https://other.example"), params)).status).toBe(403);
  jest.mocked(openPayFetch)
    .mockResolvedValueOnce(Response.json({ ...record, status: "COMPLETED" }))
    .mockResolvedValueOnce(Response.json({}, { status: 409 }));
  expect((await simulateFundingConfirmation(post(), params)).status).toBe(200);
  expect((await simulateFundingConfirmation(post(), params)).status).toBe(409);
  expect(openPayFetch).toHaveBeenCalledWith(`/v1/funding/${reference}/simulate-confirm`, "POST", undefined, "server-token");
});
