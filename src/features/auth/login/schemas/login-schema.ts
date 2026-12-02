import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .max(255, "Email is too long")
    .pipe(z.email("Enter a valid email")),
  password: z.string().min(1, "Enter your password").max(1024, "Password is too long"),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
