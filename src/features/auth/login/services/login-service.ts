import { postAuth } from "../../lib/auth-api";
import { sessionSchema } from "../../lib/session-schema";
import { LoginError, type LoginCredentials, type LoginResult } from "../types/login";

export async function login({ email, password }: LoginCredentials): Promise<LoginResult> {
  return postAuth("login", { email, password }, sessionSchema, (status) =>
    new LoginError(
      status === 401 ? "Incorrect email or password."
        : status === 429 ? "Too many attempts. Please try again later."
        : "Unable to log in. Please try again.",
    ),
  );
}
