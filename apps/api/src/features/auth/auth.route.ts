import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { generateAuthUrl, handleOAuthCallback, verifyOAuthState } from "./auth.service";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AuthStatus } from "@github-rpg/shared";

const getFrontendUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";

/**
 * Schema for OAuth callback query parameters
 */
const oauthCallbackQuerySchema = z.object({
  code: z.string().min(1, "Authorization code is required"),
  state: z.string().min(1, "State parameter is required"),
});

export const authRoute = new Hono()
  .get("/login", (c) => {
    const url = generateAuthUrl();
    return c.redirect(url);
  })
  .get(
    "/callback",
    zValidator("query", oauthCallbackQuerySchema, (result, c) => {
      if (!result.success) {
        const frontendUrl = getFrontendUrl();
        return c.redirect(`${frontendUrl}/login?error=invalid_params`);
      }
    }),
    async (c) => {
      const { code, state } = c.req.valid("query");

      // Verify state parameter for CSRF protection
      if (!verifyOAuthState(state)) {
        console.error("OAuth callback error: Invalid or missing state parameter");
        return c.redirect(`${getFrontendUrl()}/login?error=invalid_state`);
      }

      try {
        const result = await handleOAuthCallback(code);

        // Redirect to frontend with token as query parameter
        const redirectUrl = `${getFrontendUrl()}/auth/callback?token=${result.token}`;
        return c.redirect(redirectUrl);
      } catch (error) {
        console.error("OAuth callback error:", error);
        return c.redirect(`${getFrontendUrl()}/login?error=auth_failed`);
      }
    }
  )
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
