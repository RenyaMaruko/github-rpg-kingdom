import { Hono } from "hono";
import { generateAuthUrl, handleOAuthCallback } from "./auth.service";
import { authMiddleware } from "../../middleware/auth.middleware";
import type { AuthStatus } from "@github-rpg/shared";

export const authRoute = new Hono()
  .get("/login", (c) => {
    const url = generateAuthUrl();
    return c.redirect(url);
  })
  .get("/callback", async (c) => {
    const code = c.req.query("code");

    if (!code) {
      return c.json({ error: "No authorization code provided" }, 400);
    }

    try {
      const result = await handleOAuthCallback(code);

      // Redirect to frontend with token as query parameter
      const frontendUrl = process.env.VITE_APP_URL || "http://localhost:5173";
      const redirectUrl = `${frontendUrl}/auth/callback?token=${result.token}`;
      return c.redirect(redirectUrl);
    } catch (error) {
      console.error("OAuth callback error:", error);
      const frontendUrl = process.env.VITE_APP_URL || "http://localhost:5173";
      return c.redirect(`${frontendUrl}/login?error=auth_failed`);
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
