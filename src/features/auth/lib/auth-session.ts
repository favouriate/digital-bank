import { queryOptions, skipToken } from "@tanstack/react-query";

import type { LoginResult } from "../login/types/login";

export const authSessionOptions = queryOptions<LoginResult | null>({
  queryKey: ["auth", "session"],
  queryFn: skipToken,
  staleTime: Infinity,
  gcTime: Infinity,
});
