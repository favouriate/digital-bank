import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { authUserSchema } from "../lib/auth-api";
import { toSession } from "../lib/session-schema";
import { authUpstream, upstreamSessionSchema } from "./auth-upstream";
import { changeSession, claimSession, createSession, readSession, SESSION_SECONDS, type StoredSession } from "./session-store";

const production = process.env.NODE_ENV === "production";
const cookieName = production ? "__Host-openpay-session" : "openpay-session";
const cookieOptions = { httpOnly: true, secure: production, sameSite: "lax", path: "/" } as const;
const loginBody = z.strictObject({ email: z.email().max(255), password: z.string().min(1).max(1024) });

function json(body: object | null, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function sessionId(request: NextRequest) {
  const value = request.cookies.get(cookieName)?.value;
  return value && /^[a-f0-9]{64}$/.test(value) ? value : undefined;
}

function clearCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  return response;
}

export function allowedOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!production) return origin === request.nextUrl.origin;

  const configured = process.env.OPENPAY_APP_ORIGIN?.trim();
  if (!configured || new URL(configured).protocol !== "https:" || new URL(configured).origin !== configured) {
    throw new Error("OPENPAY_APP_ORIGIN must be the public HTTPS origin.");
  }
  return origin === configured;
}

const registrationBody = z.strictObject({
  email: z.email().max(255),
  password: z.string().min(8).max(72),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
});

export async function registerAccount(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const parsed = registrationBody.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return json({}, 400);

    const response = await authUpstream("register", parsed.data);
    if (!response.ok) {
      return json({}, [400, 409, 429].includes(response.status) ? response.status : 503);
    }

    return json(authUserSchema.parse(await response.json()), 201);
  } catch {
    return unavailable();
  }
}

function unavailable() {
  return json({ message: "Authentication is temporarily unavailable." }, 503);
}

export async function startSession(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const parsed = loginBody.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return json({}, 400);
    const response = await authUpstream("login", parsed.data);
    if (!response.ok) return json({}, [400, 401, 429].includes(response.status) ? response.status : 503);
    const { user, tokens } = upstreamSessionSchema.parse(await response.json());
    const id = await createSession(tokens);
    const result = json(toSession(user, Date.now() + tokens.expiresIn * 1000));
    result.cookies.set(cookieName, id, { ...cookieOptions, maxAge: SESSION_SECONDS });
    return result;
  } catch {
    return unavailable();
  }
}

async function revokeSession(id: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSession(id);
    if (!current) return true;
    const marker = await claimSession(id, current.raw);
    if (!marker) continue;

    try {
      const response = await authUpstream("logout", { refreshToken: current.session.refreshToken });
      if (!response.ok && response.status !== 401) return false;
      await changeSession(id, marker, "", 0);
      return true;
    } finally {
      // Signing out can be retried if the upstream or network failed.
      await changeSession(id, marker, current.raw, current.session.deadline);
    }
  }
  return false;
}

export async function endSession(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const id = sessionId(request);
    if (id && !await revokeSession(id)) return unavailable();
    return clearCookie(json({}));
  } catch {
    return unavailable();
  }
}

async function revokeAllSessions(id: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSession(id);
    if (!current) return 401;
    const marker = await claimSession(id, current.raw);
    if (!marker) continue;

    let { accessToken } = current.session;
    let restore = current.raw;
    try {
      if (current.session.expiresAt <= Date.now() + 5000) {
        // Never restore a refresh token once its rotation has been attempted.
        restore = "";
        const refreshed = await authUpstream("refresh", { refreshToken: current.session.refreshToken });
        if (!refreshed.ok) return refreshed.status === 401 ? 401 : 503;

        const { tokens } = upstreamSessionSchema.parse(await refreshed.json());
        accessToken = tokens.accessToken;
        restore = JSON.stringify({
          accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: Date.now() + tokens.expiresIn * 1000,
          deadline: current.session.deadline,
        });
      }

      const response = await authUpstream("logout-all", undefined, accessToken);
      if (!response.ok) return response.status === 401 ? 401 : 503;
      restore = "";
      return 200;
    } finally {
      // If revocation failed, retain the latest usable token for a manual retry.
      await changeSession(id, marker, restore, current.session.deadline);
    }
  }
  return 503;
}

export async function endAllSessions(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const id = sessionId(request);
    const status = id ? await revokeAllSessions(id) : 401;
    if (status === 401) return json({ message: "Sign in again to sign out of all devices." }, 401);
    if (status !== 200) return unavailable();
    return clearCookie(json({}));
  } catch {
    return unavailable();
  }
}

async function rotateSession(id: string, marker: string, session: StoredSession) {
  try {
    const response = await authUpstream("refresh", { refreshToken: session.refreshToken });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error("OpenPay refresh is unavailable.");

    const { tokens } = upstreamSessionSchema.parse(await response.json());
    const renewed = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
      deadline: session.deadline,
    };
    return await changeSession(id, marker, JSON.stringify(renewed), session.deadline) ? renewed : null;
  } finally {
    // A timeout may occur after rotation. Never restore or retry the previous token.
    await changeSession(id, marker, "", 0);
  }
}

export async function getSessionAccess(request: NextRequest) {
  const id = sessionId(request);
  if (!id) return null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSession(id);
    if (!current) return null;
    if (current.session.expiresAt > Date.now() + 5000) return current.session.accessToken;

    const marker = await claimSession(id, current.raw);
    if (!marker) continue;
    return (await rotateSession(id, marker, current.session))?.accessToken ?? null;
  }
  throw new Error("An OpenPay session operation is still pending.");
}

export async function currentSession(request: NextRequest) {
  try {
    // This read can rotate credentials and therefore requires a same-origin POST.
    if (!allowedOrigin(request)) return json({}, 403);
    const id = sessionId(request);
    if (!id) return json(null);

    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await readSession(id);
      if (!current) return json(null);
      const { session } = current;
      if (session.expiresAt > Date.now() + 5000) {
        const response = await authUpstream("me", undefined, session.accessToken);
        if (response.ok) {
          return json(toSession(authUserSchema.parse(await response.json()), session.expiresAt));
        }
        if (response.status === 404) {
          if (await changeSession(id, current.raw, "", 0)) return json(null);
          continue;
        }
        if (response.status !== 401) return unavailable();
      }

      const marker = await claimSession(id, current.raw);
      if (!marker) continue;
      const renewed = await rotateSession(id, marker, session);
      if (!renewed) return json(null);
      const profile = await authUpstream("me", undefined, renewed.accessToken);
      if (!profile.ok) return unavailable();
      return json(toSession(authUserSchema.parse(await profile.json()), renewed.expiresAt));
    }

    return unavailable();
  } catch {
    return unavailable();
  }
}
