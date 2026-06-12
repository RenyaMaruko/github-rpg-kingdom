/**
 * 村 Route 層
 *
 * HTTP のエントリポイントのみを担当する。リクエストを受け、サービスを呼び、レスポンスを返す。
 */

import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getVillage } from "./villages.service";

export const villagesRoute = new Hono()
  /**
   * GET /villages/me
   * ログイン中ユーザーの村を取得する。
   * 村データを返し、まだ未生成なら 404 を返す。
   */
  .get("/me", authMiddleware, async (c) => {
    const user = c.get("user");

    try {
      const village = await getVillage(user.sub);

      // まだ村が生成されていない場合は 404
      if (!village) {
        return c.json(
          { error: "Village not found. Please sync your data first." },
          404
        );
      }

      return c.json(village);
    } catch (error) {
      // 村取得時のエラー
      console.error("Village fetch error:", error);
      return c.json({ error: "Failed to fetch village data" }, 500);
    }
  });
