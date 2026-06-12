import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { generateAuthUrl, handleOAuthCallback, verifyOAuthState } from "./auth.service";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AuthStatus } from "@github-rpg/shared";

const getFrontendUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";

/**
 * OAuth コールバックのクエリパラメータ用スキーマ
 */
const oauthCallbackQuerySchema = z.object({
  code: z.string().min(1, "Authorization code is required"),
  state: z.string().min(1, "State parameter is required"),
});

export const authRoute = new Hono()
  // GET /auth/login: GitHub の認可ページへリダイレクトする
  .get("/login", (c) => {
    const url = generateAuthUrl();
    return c.redirect(url);
  })
  // GET /auth/callback: GitHub からの認可コールバックを処理する
  .get(
    "/callback",
    zValidator("query", oauthCallbackQuerySchema, (result, c) => {
      // パラメータ不正ならフロントのログイン画面へエラー付きで戻す
      if (!result.success) {
        const frontendUrl = getFrontendUrl();
        return c.redirect(`${frontendUrl}/login?error=invalid_params`);
      }
    }),
    async (c) => {
      const { code, state } = c.req.valid("query");

      // CSRF 対策として state パラメータを検証する
      if (!verifyOAuthState(state)) {
        console.error("OAuth callback error: Invalid or missing state parameter");
        return c.redirect(`${getFrontendUrl()}/login?error=invalid_state`);
      }

      try {
        const result = await handleOAuthCallback(code);

        // 発行した JWT をクエリパラメータに付けてフロントへリダイレクト
        const redirectUrl = `${getFrontendUrl()}/auth/callback?token=${result.token}`;
        return c.redirect(redirectUrl);
      } catch (error) {
        // 認証処理に失敗した場合はエラー付きでログイン画面へ戻す
        console.error("OAuth callback error:", error);
        return c.redirect(`${getFrontendUrl()}/login?error=auth_failed`);
      }
    }
  )
  // GET /auth/me: JWT から現在ログイン中のユーザー情報を返す
  .get("/me", authMiddleware, (c) => {
    const user = c.get("user");
    const response: AuthStatus = {
      authenticated: true,
      user: {
        id: user.sub,
        githubId: user.githubId,
        username: user.username,
        avatarUrl: user.avatarUrl,
      },
    };
    return c.json(response);
  });
