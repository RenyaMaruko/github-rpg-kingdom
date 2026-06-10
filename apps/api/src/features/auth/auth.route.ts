import { Hono } from "hono";
import { generateAuthUrl, handleOAuthCallback, verifyOAuthState } from "./auth.service";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AuthStatus } from "@github-rpg/shared";

const getFrontendUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";

export const authRoute = new Hono()
  .get("/login", (c) => {
    const url = generateAuthUrl();
    return c.redirect(url);
  })
  .get("/callback", async (c) => {
    const code = c.req.query("code");
    const state = c.req.query("state");

    if (!code) {
      return c.json({ error: "No authorization code provided" }, 400);
    }

    // Verify state parameter for CSRF protection
    if (!state || !verifyOAuthState(state)) {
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
  })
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
