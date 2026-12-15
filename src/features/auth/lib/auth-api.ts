import { z } from "zod";

export const authUserSchema = z.object({
  id: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.email(),
});

export async function postAuth<T>(
  action: "login" | "register",
  body: object,
  schema: z.ZodType<T>,
  errorForStatus: (status?: number) => Error,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api/v1/auth/${action}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw errorForStatus();
  }

  if (!response.ok) throw errorForStatus(response.status);

  const payload: unknown = await response.json().catch(() => null);
  const result = schema.safeParse(payload);
  if (!result.success) throw errorForStatus();
  return result.data;
}
