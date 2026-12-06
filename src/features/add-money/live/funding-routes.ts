import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { openPayFetch } from "@/features/auth/server/auth-upstream";
import { allowedOrigin, getSessionAccess } from "@/features/auth/server/session-routes";
import { fundingAmount, fundingRecord, fundingStatus } from "./funding-contract";

function json(data: object, status: number) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function forward<T extends object>(
  request: NextRequest, path: string, method: "GET" | "POST", schema: z.ZodType<T>, body?: object,
) {
  const token = await getSessionAccess(request);
  if (!token) return json({}, 401);
  const response = await openPayFetch(path, method, body, token);
  if (!response.ok) {
    return json({}, [400, 401, 403, 404, 409, 429].includes(response.status) ? response.status : 502);
  }

  const data = schema.safeParse(await response.json().catch(() => undefined));
  return data.success ? json(data.data, response.status) : json({}, 502);
}

export async function initiateFunding(request: NextRequest) {
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const input = z.strictObject({ amount: fundingAmount }).safeParse(await request.json().catch(() => undefined));
    if (!input.success) return json({}, 400);
    return await forward(request, "/v1/funding/initiate", "POST", fundingRecord, input.data);
  } catch {
    return json({}, 503);
  }
}

type ReferenceParams = { params: Promise<{ reference: string }> };

export async function getFundingStatus(request: NextRequest, { params }: ReferenceParams) {
  try {
    const reference = z.uuid().safeParse((await params).reference);
    if (!reference.success) return json({}, 400);
    return await forward(request, `/v1/funding/${reference.data}`, "GET", fundingStatus);
  } catch {
    return json({}, 503);
  }
}

export async function simulateFundingConfirmation(request: NextRequest, { params }: ReferenceParams) {
  if (process.env.NODE_ENV !== "development") return json({}, 404);
  try {
    if (!allowedOrigin(request)) return json({}, 403);
    const reference = z.uuid().safeParse((await params).reference);
    if (!reference.success) return json({}, 400);
    return await forward(request, `/v1/funding/${reference.data}/simulate-confirm`, "POST", fundingRecord);
  } catch {
    return json({}, 503);
  }
}
