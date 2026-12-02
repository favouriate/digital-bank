import { z } from "zod";

import { authUserSchema, postAuth } from "../../lib/auth-api";
import { LoginError, type LoginCredentials, type LoginResult } from "../types/login";

const loginResponseSchema = z.object({
  user: authUserSchema,
  tokens: z.object({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    expiresIn: z.number().int().positive().max(2_147_483),
  }),
});

export async function login(credentials: LoginCredentials): Promise<LoginResult> {
  const { email, password } = credentials;
  const { user, tokens } = await postAuth("login", { email, password }, loginResponseSchema, (status) =>
    new LoginError(
      status === 401 ? "Incorrect email or password."
        : status === 429 ? "Too many attempts. Please try again later."
        : "Unable to log in. Please try again.",
    ),
  );

  const { id, firstName, lastName } = user;
  return {
    expiresAt: Date.now() + tokens.expiresIn * 1000,
    user: {
      id,
      name: `${firstName} ${lastName}`,
      firstName,
      initials: `${Array.from(firstName)[0]}${Array.from(lastName)[0]}`.toUpperCase(),
      avatarUrl: null,
    },
  };
}
