/**
 * Village Route Layer
 *
 * HTTP entry point only. Receives requests, calls service, returns responses.
 */

import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getVillage } from "./villages.service";

export const villagesRoute = new Hono()
  /**
   * GET /villages/me
   * Get the current user's village.
   * Returns the village data or 404 if not yet generated.
   */
  .get("/me", authMiddleware, async (c) => {
    const user = c.get("user");

    try {
      const village = await getVillage(user.sub);

      if (!village) {
        return c.json(
          { error: "Village not found. Please sync your data first." },
          404
        );
      }

      return c.json(village);
    } catch (error) {
      console.error("Village fetch error:", error);
      return c.json({ error: "Failed to fetch village data" }, 500);
    }
  });
