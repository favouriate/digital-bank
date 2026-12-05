"use client";

import { useRouter } from "next/navigation";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { resetDemoLedger } from "@/mocks/demo-ledger";
import { authSessionOptions } from "../lib/auth-session";

export const logoutMutationKey = ["auth", "logout"] as const;

export function useLogoutMutation(scope: "current" | "all") {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pending = useIsMutating({ mutationKey: logoutMutationKey });

  const mutation = useMutation({
    mutationKey: scope === "all" ? [...logoutMutationKey, "all"] : logoutMutationKey,
    retry: false,
    mutationFn: async () => {
      const endpoint = scope === "all" ? "logout-all" : "logout";
      const response = await fetch(`/api/v1/auth/${endpoint}`, {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(scope === "all" ? 30_000 : 20_000),
      }).catch(() => { throw new Error("Unable to sign out. Please try again."); });
      if (!response.ok) {
        if (scope === "all" && response.status === 401) {
          throw new Error("Sign in again to sign out of all devices.");
        }
        throw new Error("Unable to sign out. Please try again.");
      }
    },
    onSuccess: async () => {
      await queryClient.cancelQueries();
      resetDemoLedger();
      queryClient.clear();
      queryClient.setQueryData(authSessionOptions.queryKey, null);
      router.replace("/login");
    },
  });

  return { ...mutation, isSigningOut: pending > 0 };
}

export function useLogout() {
  const { mutate, isSigningOut } = useLogoutMutation("current");
  return () => {
    if (!isSigningOut) mutate();
  };
}
