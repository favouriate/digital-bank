"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authSessionOptions } from "../../lib/auth-session";
import { login } from "../services/login-service";
import type { LoginCredentials } from "../types/login";

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    gcTime: 0,
    retry: false,
    onSuccess: (session) => queryClient.setQueryData(authSessionOptions.queryKey, session),
    mutationKey: ["auth", "login"],
    mutationFn: (credentials: LoginCredentials) => login(credentials),
  });
}
