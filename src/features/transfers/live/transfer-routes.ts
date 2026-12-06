import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { allowedOrigin, getSessionAccess } from "@/features/auth/server/session-routes";
import { transferInput, transferPage, transferRecord } from "./transfer-contract";

function json(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function forward<T extends object>(
  request: NextRequest,
  path: string,
  schema: z.ZodType<T>,
  attempt?: { input: z.infer<typeof transferInput>; key: string },
) {
  try {
    const token = await getSessionAccess(request);
    if (!token) return json({}, 401);
    const method = attempt ? "POST" : "GET";
    const response = await openPayFetch(path, method, attempt?.input, token, attempt?.key);
    if (!response.ok) {
      return json({}, [400, 401, 403, 404, 409, 429].includes(response.status) ? response.status : 502);
    }
    const data = schema.safeParse(await response.json().catch(() => undefined));
    return data.success ? json(data.data, response.status) : json({}, 502);
  } catch {
    return json({}, 503);
  }
}

export async function createTransfer(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const key = z.uuid().safeParse(request.headers.get("idempotency-key"));
    const input = transferInput.safeParse(await request.json().catch(() => undefined));
    if (!key.success || !input.success) return json({}, 400);
    return forward(request, "/v1/transfers", transferRecord, { input: input.data, key: key.data });
  } catch {
    return json({}, 503);
  }
}

export function listTransfers(request: NextRequest) {
  const cursor = z.uuid().optional().safeParse(request.nextUrl.searchParams.get("cursor") ?? undefined);
  if (!cursor.success) return json({}, 400);
  const query = new URLSearchParams({ limit: "20" });
  if (cursor.data) query.set("cursor", cursor.data);
  return forward(request, `/v1/transfers?${query}`, transferPage);
}

export async function getTransfer(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return json({}, 400);
  return forward(request, `/v1/transfers/${id.data}`, transferRecord);
}
