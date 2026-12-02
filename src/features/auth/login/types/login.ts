import type { User } from "@/types/user";

export type LoginCredentials = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type LoginResult = {
  user: User;
  expiresAt: number;
};

export class LoginError extends Error {
  constructor(message = "Incorrect email or password") {
    super(message);
    this.name = "LoginError";
  }
}
