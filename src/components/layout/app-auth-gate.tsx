"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { authSessionOptions } from "@/features/auth/lib/auth-session";

export function AppAuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(authSessionOptions);

  useEffect(() => {
    if (!session) {
      router.replace("/login");
      return;
    }

    function expireSession() {
      queryClient.clear();
      router.replace("/login");
    }

    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      expireSession();
      return;
    }

    const timeout = window.setTimeout(expireSession, remaining);
    return () => window.clearTimeout(timeout);
  }, [queryClient, router, session]);

  if (!session) return null;
  return children;
}
