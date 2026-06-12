import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getUserProfile } from "./users.service";

export const usersRoute = new Hono()
  // GET /users/me: ログイン中ユーザーのプロフィールを返す
  .get("/me", authMiddleware, async (c) => {
    const jwtUser = c.get("user");
    const profile = await getUserProfile(jwtUser.sub);

    // ユーザーが見つからなければ 404
    if (!profile) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json(profile);
  });
