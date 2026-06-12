import { z } from "zod";

// ログインAPIのレスポンススキーマ。
// 発行された JWT トークンと、認証したユーザーのプロフィールを返す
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

// 認証状態の確認APIのレスポンススキーマ。
// ログイン済みかどうかと、ログイン中ならユーザー情報（未ログインなら null）を返す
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
