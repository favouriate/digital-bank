import { createHash, randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@redis/client";
import { z } from "zod";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const tokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
});
const storedSchema = tokensSchema.omit({ expiresIn: true }).extend({
  expiresAt: z.number(),
  deadline: z.number(),
});
export type StoredSession = z.infer<typeof storedSchema>;

function makeClient() {
  const url = process.env.OPENPAY_SESSION_REDIS_URL ??
    (process.env.NODE_ENV === "production" ? undefined : "redis://localhost:6379");
  if (!url) throw new Error("OPENPAY_SESSION_REDIS_URL is required.");
  const client = createClient({
    url,
    disableOfflineQueue: true,
    socket: { connectTimeout: 3000, reconnectStrategy: false },
  });
  client.on("error", () => console.error("OpenPay session store connection failed."));
  return client;
}

let connection: Promise<ReturnType<typeof makeClient>> | undefined;

async function redis() {
  if (!connection) {
    const client = makeClient();
    connection = client.connect().then(() => client).catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
    client.once("end", () => { connection = undefined; });
  }
  const client = await connection;
  if (!client.isReady) {
    connection = undefined;
    throw new Error("OpenPay session store is unavailable.");
  }
  return client.withCommandOptions({ timeout: 3000, rejectInFlight: true });
}

export function sessionKey(id: string) {
  return `openpay:web-session:v1:${createHash("sha256").update(id).digest("hex")}`;
}

export async function createSession(tokens: z.infer<typeof tokensSchema>) {
  const id = randomBytes(32).toString("hex");
  const deadline = Date.now() + SESSION_SECONDS * 1000;
  await (await redis()).set(sessionKey(id), JSON.stringify({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: Date.now() + tokens.expiresIn * 1000,
    deadline,
  }), { expiration: { type: "PXAT", value: deadline } });
  return id;
}

export async function readSession(id: string) {
  const client = await redis();
  const key = sessionKey(id);
  for (let attempt = 0; attempt < 20; attempt++) {
    const raw = await client.get(key);
    if (!raw) return null;
    if (!raw.startsWith("pending:")) return { raw, session: storedSchema.parse(JSON.parse(raw)) };
    await delay(100);
  }
  throw new Error("An OpenPay session operation is still pending.");
}

// Compare-and-set prevents concurrent refreshes from submitting the same token.
// A crashed worker leaves a short-lived marker. It cannot re-expose the old token.
const compareAndSet = `
  if redis.call("GET", KEYS[1]) ~= ARGV[1] then return 0 end
  if ARGV[2] == "" then redis.call("DEL", KEYS[1])
  else redis.call("SET", KEYS[1], ARGV[2], "PXAT", ARGV[3]) end
  return 1
`;

export async function changeSession(id: string, previous: string, next: string, deadline: number) {
  const result = await (await redis()).eval(compareAndSet, {
    keys: [sessionKey(id)],
    arguments: [previous, next, String(deadline)],
  });
  return result === 1;
}

export async function claimSession(id: string, previous: string) {
  const marker = `pending:${randomBytes(16).toString("hex")}`;
  return await changeSession(id, previous, marker, Date.now() + 30_000) ? marker : null;
}
