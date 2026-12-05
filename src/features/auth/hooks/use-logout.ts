"use client";

import { useRouter } from "next/navigation";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { resetDemoLedger } from "@/mocks/demo-ledger";
import { authSessionOptions } from "../lib/auth-session";

export const logoutMutationKey = ["auth", "logout"] as const;

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pending = useIsMutating({ mutationKey: logoutMutationKey });

  const { mutate } = useMutation({
    mutationKey: logoutMutationKey,
    retry: false,
    mutationFn: async () => {
      const response = await fetch("/api/v1/auth/logout", {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error("Unable to sign out.");
    },
    onSuccess: async () => {
      await queryClient.cancelQueries();
      resetDemoLedger();
      queryClient.clear();
      queryClient.setQueryData(authSessionOptions.queryKey, null);
      router.replace("/login");
    },
  });

  return () => {
    if (!pending) mutate();
  };
}
