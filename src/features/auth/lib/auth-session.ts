import { queryOptions } from "@tanstack/react-query";
import { sessionSchema } from "./session-schema";

export const authSessionOptions = queryOptions({
  queryKey: ["auth", "session"],
  queryFn: async ({ signal }) => {
    const response = await fetch("/api/v1/auth/session", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
    });
    if (!response.ok) throw new Error("Unable to verify your session.");
    return sessionSchema.nullable().parse(await response.json());
  },
  staleTime: 30_000,
  retry: 1,
  refetchInterval: (query) => {
    const session = query.state.data;
    if (!session || query.state.status === "error") return false;
    return Math.min(2_000_000_000, Math.max(1000, session.expiresAt - Date.now() - 5000));
  },
});
