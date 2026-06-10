/**
 * Character Route Layer
 *
 * HTTP entry point only. Receives requests, calls service, returns responses.
 */

import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getCharacter } from "./characters.service";

export const charactersRoute = new Hono()
  /**
   * GET /characters/me
   * Get the current user's character.
   * Returns the character data or 404 if not yet generated.
   */
  .get("/me", authMiddleware, async (c) => {
    const user = c.get("user");

    try {
      const character = await getCharacter(user.sub);

      if (!character) {
        return c.json(
          { error: "Character not found. Please sync your data first." },
          404
        );
      }

      return c.json(character);
    } catch (error) {
      console.error("Character fetch error:", error);
      return c.json({ error: "Failed to fetch character data" }, 500);
    }
  });
