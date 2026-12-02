import { z } from "zod";

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(100),
  lastName: z.string().trim().min(1, "Enter your last name").max(100),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .max(255, "Email is too long")
    .pipe(z.email("Enter a valid email")),
  password: z
    .string()
    .min(1, "Enter your password")
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .regex(/[A-Z]/, "Add an uppercase letter")
    .regex(/[a-z]/, "Add a lowercase letter")
    .regex(/[0-9]/, "Add a number")
    .regex(/[-#!$@£%^&*()_+|~=`{}\[\]:";'<>?,.\/\\ ]/, "Add a special character"),
  acceptedTerms: z.boolean().refine((value) => value === true, {
    message: "Accept the Terms of Service to continue",
  }),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
