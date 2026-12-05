"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMutationState, useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { logoutMutationKey } from "@/features/auth/hooks/use-logout";

export function AppAuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const session = useQuery(authSessionOptions);
  const logoutStatus = useMutationState({
    filters: { mutationKey: logoutMutationKey, exact: true },
    select: (mutation) => mutation.state.status,
  }).at(-1);

  useEffect(() => {
    if (session.isSuccess && session.data === null) router.replace("/login");
  }, [router, session.data, session.isSuccess]);

  if (session.isPending) return <p role="status">Checking your session…</p>;
  if (session.isError) {
    return (
      <div className="space-y-3 p-4">
        <p role="alert">Unable to verify your session.</p>
        <Button onClick={() => void session.refetch()}>Try again</Button>
      </div>
    );
  }
  if (!session.data) return null;
  return (
    <>
      {logoutStatus === "error" && (
        <p className="p-3 text-sm text-destructive" role="alert">
          Unable to sign out. Please try again.
        </p>
      )}
      {children}
    </>
  );
}
