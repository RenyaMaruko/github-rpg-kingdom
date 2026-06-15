import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getUserAccessToken } from "../../infrastructure/auth/user-credentials";
import {
  triggerInitialSync,
  triggerRefreshSync,
  getSyncStatus,
  checkHasData,
  getUserActivitySummary,
  getUserRepositoryActivities,
  getUserContributionCalendar,
  getUserContributionYears,
  getUserStreak,
  getUserRecentActivities,
} from "./activities.service";
import type { OnSyncComplete } from "./activities.service";

/**
 * activities ルートを生成するファクトリ関数。
 * onSyncComplete コールバックはコンポジションルート（app.ts）から注入する。
 * これは feature 間の直接 import を避けるため（アーキテクチャ規約: feature 同士は import しない）。
 */
export function createActivitiesRoute(onSyncComplete?: OnSyncComplete) {
  return new Hono()
    /**
     * POST /activities/sync
     * GitHub データの初回同期をトリガーする。
     * まだデータが無い場合のみ実行する（冪等）。
     */
    .post("/sync", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        // アクセストークンは infrastructure 層から取得する（auth feature 経由ではない）
        const accessToken = await getUserAccessToken(user.sub);
        if (!accessToken) {
          return c.json(
            {
              status: "error" as const,
              message: "No access token found. Please re-login.",
            },
            401
          );
        }

        // feature 間の import を避けるため accessToken と username をサービスに渡す。
        // onSyncComplete コールバックは同期後にキャラクターを生成・更新する。
        // feature の独立性を保つためコンポジションルートから注入される。
        const status = await triggerInitialSync(
          user.sub,
          accessToken,
          user.username,
          onSyncComplete
        );
        return c.json(status);
      } catch (error) {
        // 同期トリガー中の予期しないエラー
        console.error("Sync trigger error:", error);
        return c.json(
          {
            status: "error" as const,
            message: "Failed to trigger sync",
          },
          500
        );
      }
    })
    /**
     * GET /activities/sync/status
     * 現在の同期ステータスを確認する。
     */
    .get("/sync/status", authMiddleware, (c) => {
      const user = c.get("user");
      const status = getSyncStatus(user.sub);
      return c.json(status);
    })
    /**
     * POST /activities/refresh
     * GitHub データの再取得をトリガーする（既にデータを持つユーザー向けの再同期）。
     * ダッシュボードの「更新」ボタンやバックグラウンド同期ジョブから利用される。
     */
    .post("/refresh", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const accessToken = await getUserAccessToken(user.sub);
        if (!accessToken) {
          return c.json(
            {
              status: "error" as const,
              message: "No access token found. Please re-login.",
            },
            401
          );
        }

        const status = await triggerRefreshSync(
          user.sub,
          accessToken,
          user.username,
          onSyncComplete
        );
        return c.json(status);
      } catch (error) {
        // 更新トリガー中の予期しないエラー
        console.error("Refresh trigger error:", error);
        return c.json(
          {
            status: "error" as const,
            message: "Failed to trigger refresh",
          },
          500
        );
      }
    })
    /**
     * GET /activities/has-data
     * ユーザーが同期済みの活動データを持っているかを確認する。
     */
    .get("/has-data", authMiddleware, async (c) => {
      const user = c.get("user");
      const hasData = await checkHasData(user.sub);
      return c.json({ hasData });
    })
    /**
     * GET /activities/summary
     * ユーザーの活動サマリー（種別ごとの合計）を取得する。
     */
    .get("/summary", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const summary = await getUserActivitySummary(user.sub);
        return c.json(summary);
      } catch (error) {
        // サマリー取得時のエラー
        console.error("Summary fetch error:", error);
        return c.json({ error: "Failed to fetch activity summary" }, 500);
      }
    })
    /**
     * GET /activities/repositories
     * ユーザーの活動データをリポジトリ単位でまとめて取得する。
     */
    .get("/repositories", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const repos = await getUserRepositoryActivities(user.sub);
        // DB のスネークケースをレスポンス用にキャメルケースへ整形
        return c.json(
          repos.map((r) => ({
            repositoryName: r.repository_name,
            isOwnRepo: r.is_own_repo,
            totalCount: Number(r.total_count),
            actionTypes: r.action_types.split(","),
          }))
        );
      } catch (error) {
        // リポジトリ別活動の取得時のエラー
        console.error("Repository activities fetch error:", error);
        return c.json(
          { error: "Failed to fetch repository activities" },
          500
        );
      }
    })
    /**
     * GET /activities/contributions
     * コントリビューショングラフ用のカレンダーデータを取得する。
     */
    .get("/contributions", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        // 全年分のカレンダーデータ・選択可能な年リスト・連続日数（ストリーク）をあわせて返す。
        // フロントは calendar を年でフィルタして「1月〜12月フル表示＋年切替」を行うため、
        // 追加の API 通信なしで全年分を一度に渡す。
        const [calendar, years, streak] = await Promise.all([
          getUserContributionCalendar(user.sub),
          getUserContributionYears(user.sub),
          getUserStreak(user.sub),
        ]);
        return c.json({ calendar, streak, years });
      } catch (error) {
        // コントリビューションデータの取得時のエラー
        console.error("Contributions fetch error:", error);
        return c.json(
          { error: "Failed to fetch contribution data" },
          500
        );
      }
    })
    /**
     * GET /activities/recent
     * ユーザーの最近の活動イベント（GitHub Events API 由来）を取得する。
     * occurred_at の降順で並んだ活動一覧を { activities } として返す。
     */
    .get("/recent", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const activities = await getUserRecentActivities(user.sub);
        return c.json({ activities });
      } catch (error) {
        // 最近の活動取得時のエラー
        console.error("Recent activities fetch error:", error);
        return c.json({ error: "Failed to fetch recent activities" }, 500);
      }
    });
}
