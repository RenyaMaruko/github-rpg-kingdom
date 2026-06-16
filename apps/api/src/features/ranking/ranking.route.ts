/**
 * ランキング Route 層
 *
 * HTTP のエントリポイントのみを担当する。リクエストを受け、サービスを呼び、レスポンスを返す。
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { RankingMetricSchema } from "@github-rpg/shared";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getRanking } from "./ranking.service";

// クエリパラメータ metric の検証スキーマ。
// 未指定や不正値のときは "level" にフォールバックする
const rankingQuerySchema = z.object({
  metric: RankingMetricSchema.optional().default("level").catch("level"),
});

export const rankingRoute = new Hono()
  /**
   * GET /rankings?metric=level|village|streak
   * 全ユーザーを対象に、指定指標の降順で順位付けしたランキングを返す。
   * metric 未指定時は level。認証必須。
   */
  .get("/", authMiddleware, zValidator("query", rankingQuerySchema), async (c) => {
    const user = c.get("user");
    const { metric } = c.req.valid("query");

    try {
      // 自分（リクエストユーザー）には isSelf=true が立つ
      const entries = await getRanking(metric, user.sub);
      return c.json({ metric, entries });
    } catch (error) {
      // ランキング取得時のエラー
      console.error("Ranking fetch error:", error);
      return c.json({ error: "Failed to fetch ranking data" }, 500);
    }
  });
