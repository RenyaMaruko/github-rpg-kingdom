import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getUserProfile } from "./users.service";

export const usersRoute = new Hono()
  .get("/me", authMiddleware, async (c) => {
    const jwtUser = c.get("user");
    const profile = await getUserProfile(jwtUser.sub);

    if (!profile) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json(profile);
  });
