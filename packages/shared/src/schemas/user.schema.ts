import { z } from "zod";

export const UserSchema = z.object({
  id: z.string().uuid(),
  githubId: z.number(),
  username: z.string(),
  avatarUrl: z.string().url(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type User = z.infer<typeof UserSchema>;

export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  githubId: z.number(),
  username: z.string(),
  avatarUrl: z.string().url(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;
