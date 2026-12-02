import { authUserSchema, postAuth } from "../../lib/auth-api";
import { RegisterError, type RegisterCredentials, type RegisterResult } from "../types/register";

export async function register(credentials: RegisterCredentials): Promise<RegisterResult> {
  const { firstName, lastName, email, password, acceptedTerms } = credentials;
  if (!acceptedTerms) throw new RegisterError("Accept the Terms of Service to continue.");

  const user = await postAuth(
    "register",
    { firstName, lastName, email, password },
    authUserSchema,
    (status) => new RegisterError(
      status === 409 ? "An account already exists for this email."
        : status === 400 ? "Check your registration details and try again."
        : status === 429 ? "Too many attempts. Please try again later."
        : undefined,
    ),
  );
  return { userId: user.id };
}
