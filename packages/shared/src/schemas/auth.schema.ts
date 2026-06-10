import { z } from "zod";

export const LoginResponseSchema = z.object({
  token: z.string(),
  user: z.object({
    id: z.string().uuid(),
    githubId: z.number(),
    username: z.string(),
    avatarUrl: z.string().url(),
  }),
});

export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const AuthStatusSchema = z.object({
  authenticated: z.boolean(),
  user: z
    .object({
      id: z.string().uuid(),
      githubId: z.number(),
      username: z.string(),
      avatarUrl: z.string().url(),
    })
    .nullable(),
});

export type AuthStatus = z.infer<typeof AuthStatusSchema>;
