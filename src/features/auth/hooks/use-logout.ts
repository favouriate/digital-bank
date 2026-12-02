"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { resetDemoLedger } from "@/mocks/demo-ledger";

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return function logout() {
    resetDemoLedger();
    queryClient.clear();
    router.replace("/login");
  };
}
