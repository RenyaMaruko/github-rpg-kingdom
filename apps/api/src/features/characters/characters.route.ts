/**
 * キャラクター Route 層
 *
 * HTTP のエントリポイントのみを担当する。リクエストを受け、サービスを呼び、レスポンスを返す。
 */

import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getCharacter } from "./characters.service";

export const charactersRoute = new Hono()
  /**
   * GET /characters/me
   * ログイン中ユーザーのキャラクターを取得する。
   * キャラクターデータを返し、まだ未生成なら 404 を返す。
   */
  .get("/me", authMiddleware, async (c) => {
    const user = c.get("user");

    try {
      const character = await getCharacter(user.sub);

      // まだキャラクターが生成されていない場合は 404
      if (!character) {
        return c.json(
          { error: "Character not found. Please sync your data first." },
          404
        );
      }

      return c.json(character);
    } catch (error) {
      // キャラクター取得時のエラー
      console.error("Character fetch error:", error);
      return c.json({ error: "Failed to fetch character data" }, 500);
    }
  });
