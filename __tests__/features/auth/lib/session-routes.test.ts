/** @jest-environment node */

import { NextRequest } from "next/server";
import { authUpstream } from "@/features/auth/server/auth-upstream";
import { currentSession, endSession, startSession } from "@/features/auth/server/session-routes";
import { changeSession, claimSession, createSession, readSession } from "@/features/auth/server/session-store";

jest.mock("@/features/auth/server/auth-upstream", () => ({
  ...jest.requireActual("@/features/auth/server/auth-upstream"),
  authUpstream: jest.fn(),
}));
jest.mock("@/features/auth/server/session-store", () => ({
  ...jest.requireActual("@/features/auth/server/session-store"),
  changeSession: jest.fn(),
  claimSession: jest.fn(),
  createSession: jest.fn(),
  readSession: jest.fn(),
}));

const origin = "http://localhost:3000";
const sessionId = "a".repeat(64);
const user = { id: "1", firstName: "Ada", lastName: "Okafor", email: "ada@example.test" };
const tokens = { accessToken: "access", refreshToken: "refresh", expiresIn: 900 };

function request(body?: object, requestOrigin = origin) {
  return new NextRequest(`${origin}/api/v1/auth/session`, {
    method: "POST",
    headers: { origin: requestOrigin, cookie: `openpay-session=${sessionId}` },
    body: body && JSON.stringify(body),
  });
}

beforeEach(() => jest.resetAllMocks());

it("creates an HttpOnly cookie and returns identity only", async () => {
  jest.mocked(authUpstream).mockResolvedValue(Response.json({ user, tokens }));
  jest.mocked(createSession).mockResolvedValue(sessionId);

  const response = await startSession(request({ email: user.email, password: "password" }));

  expect(response.status).toBe(200);
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  expect(await response.json()).toEqual({
    user: { id: "1", firstName: "Ada", name: "Ada Okafor", initials: "AO", avatarUrl: null },
    expiresAt: expect.any(Number),
  });
  expect(createSession).toHaveBeenCalledWith(tokens);
});

it("rejects cross-origin changes before calling the API", async () => {
  const response = await endSession(request(undefined, "https://untrusted.example"));
  expect(response.status).toBe(403);
  expect(authUpstream).not.toHaveBeenCalled();
});

function expiredSession() {
  jest.mocked(readSession).mockResolvedValue({
    raw: "old",
    session: { accessToken: "old-access", refreshToken: "old-refresh", expiresAt: 0, deadline: Date.now() + 60_000 },
  });
  jest.mocked(claimSession).mockResolvedValue("pending:claimed");
  jest.mocked(changeSession).mockResolvedValue(true);
}

it("claims an expired session, rotates the refresh token and loads the profile", async () => {
  expiredSession();
  jest.mocked(authUpstream)
    .mockResolvedValueOnce(Response.json({ user, tokens }))
    .mockResolvedValueOnce(Response.json(user));

  const response = await currentSession(request());

  expect(response.status).toBe(200);
  expect(claimSession).toHaveBeenCalledWith(sessionId, "old");
  expect(authUpstream).toHaveBeenNthCalledWith(1, "refresh", { refreshToken: "old-refresh" });
  expect(authUpstream).toHaveBeenNthCalledWith(2, "me", undefined, "access");
  expect(changeSession).toHaveBeenCalledWith(sessionId, "pending:claimed", expect.stringContaining('"refreshToken":"refresh"'), expect.any(Number));
});

it("does not retry an old refresh token when rotation has an uncertain outcome", async () => {
  expiredSession();
  jest.mocked(authUpstream).mockRejectedValue(new Error("timeout"));

  const response = await currentSession(request());

  expect(response.status).toBe(503);
  expect(authUpstream).toHaveBeenCalledTimes(1);
  expect(changeSession).toHaveBeenCalledWith(sessionId, "pending:claimed", "", 0);
});

it("revokes the backend refresh token before clearing the browser cookie", async () => {
  expiredSession();
  jest.mocked(authUpstream).mockResolvedValue(Response.json({ message: "Signed out" }));

  const response = await endSession(request());

  expect(response.status).toBe(200);
  expect(authUpstream).toHaveBeenCalledWith("logout", { refreshToken: "old-refresh" });
  expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
});
