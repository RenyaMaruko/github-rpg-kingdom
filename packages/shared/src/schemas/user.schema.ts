import { z } from "zod";

// ユーザー情報の完全なスキーマ（作成・更新日時を含む）。
// DB から取得したユーザーレコードを表す
export const UserSchema = z.object({
  id: z.string().uuid(),
  githubId: z.number(),
  username: z.string(),
  avatarUrl: z.string().url(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type User = z.infer<typeof UserSchema>;

// ユーザープロフィールのスキーマ。
// クライアントへ公開する最小限の情報のみを含む（日時やトークンは含めない）
export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  githubId: z.number(),
  username: z.string(),
  avatarUrl: z.string().url(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;
