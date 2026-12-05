import { z } from "zod";
import { authUserSchema } from "./auth-api";

export const sessionSchema = z.object({
  expiresAt: z.number(),
  user: z.object({
    id: z.string(),
    firstName: z.string(),
    name: z.string(),
    initials: z.string(),
    avatarUrl: z.string().nullable(),
  }),
});

export function toSession(user: z.infer<typeof authUserSchema>, expiresAt: number) {
  const { id, firstName, lastName } = user;
  return {
    expiresAt,
    user: {
      id,
      firstName,
      name: `${firstName} ${lastName}`,
      initials: `${Array.from(firstName)[0]}${Array.from(lastName)[0]}`.toUpperCase(),
      avatarUrl: null,
    },
  };
}
