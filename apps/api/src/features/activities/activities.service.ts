import { fetchAllGitHubData } from "../../infrastructure/github/github.fetcher";
import {
  fetchUserEvents,
  parseUserEvents,
} from "../../infrastructure/github/github.events";
import {
  batchUpsertActivities,
  batchUpsertUserEvents,
  getRecentActivities,
  hasUserActivities,
  getActivitySummary,
  getActivitiesByRepository,
  getContributionCalendar,
  getContributionYears,
  getStreakDays,
} from "./activities.repository";
import type { SyncStatus, ActivitySummary } from "@github-rpg/shared";

/**
 * ユーザーごとの同期ステータスをメモリ上で保持するマップ（userId -> SyncStatus）。
 * 同期が進行中か、完了したか、エラーになったかを追跡する。
 * 本番環境では永続化するか Redis を使うべき。
 */
const syncStatusMap = new Map<string, SyncStatus>();

/**
 * ユーザーが既に同期済みの活動データを持っているかを確認する。
 */
export async function checkHasData(userId: string): Promise<boolean> {
  return hasUserActivities(userId);
}

/**
 * ユーザーの現在の同期ステータスを取得する。
 * まだ一度も同期が開始されていなければ 'idle' を返す。
 */
export function getSyncStatus(userId: string): SyncStatus {
  return syncStatusMap.get(userId) || { status: "idle" };
}

/**
 * 同期完了後の後処理を行うコールバックの型。
 * feature 間の直接 import を避けるため、ルート層からこれを渡す。
 *
 * userId・username・活動サマリーを受け取り、後続の feature
 * （キャラクター・村）を生成・更新できるようにする。
 */
export type OnSyncComplete = (
  userId: string,
  username: string,
  summary: ActivitySummary
) => Promise<void>;

/**
 * ユーザーの GitHub データの初回同期をトリガーする。
 * 非同期処理で、まずステータスを即座に 'syncing' にしてから
 * バックグラウンドで処理を進める。
 *
 * 既にデータがある場合、または同期が進行中の場合は何もしない（no-op）。
 *
 * accessToken と username は feature 間の import を避けるためルート層から渡される
 * （アーキテクチャ規約: feature 同士は import しない）。
 *
 * onSyncComplete は同期成功後に走る任意のコールバック。
 * ルート層がこれを使い、feature 間 import なしでキャラクター生成をトリガーする。
 */
export async function triggerInitialSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<SyncStatus> {
  // 既に同期中なら現在のステータスをそのまま返す
  const currentStatus = syncStatusMap.get(userId);
  if (currentStatus?.status === "syncing") {
    return currentStatus;
  }

  // 既にデータを持っている場合の処理
  const hasData = await hasUserActivities(userId);
  if (hasData) {
    const summary = await getActivitySummary(userId);

    // 同期済みユーザーでもキャラクター・村が確実に生成されるよう
    // 後処理コールバックを実行する
    if (onSyncComplete) {
      try {
        await onSyncComplete(userId, username, summary);
      } catch (err) {
        console.error("Post-sync callback error (existing data):", err);
      }
    }

    const completedStatus: SyncStatus = {
      status: "completed",
      message: "Data already synced",
      summary,
    };
    syncStatusMap.set(userId, completedStatus);
    return completedStatus;
  }

  // ステータスを「同期中」に設定
  const syncingStatus: SyncStatus = {
    status: "syncing",
    message: "GitHub data is being fetched...",
  };
  syncStatusMap.set(userId, syncingStatus);

  // バックグラウンドで同期を開始（完了を待たずに即レスポンスを返す）
  performSync(userId, accessToken, username, onSyncComplete).catch((error) => {
    console.error(`Sync failed for user ${userId}:`, error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // トークン関連のエラーかどうかを判定
    const isTokenError =
      errorMessage.includes("401") ||
      errorMessage.includes("Bad credentials") ||
      errorMessage.includes("Unauthorized") ||
      errorMessage.includes("token");

    syncStatusMap.set(userId, {
      status: "error",
      message: isTokenError
        ? "GitHub API token is invalid or has been revoked. Please re-login."
        : `Sync failed: ${errorMessage}`,
    });
  });

  return syncingStatus;
}

/**
 * 実際の同期処理を行う。
 * GitHub API からデータを取得し、DB に保存する。
 *
 * feature の独立性を保つため、auth.repository から取得せず
 * accessToken と username は呼び出し元（ルート層）から受け取る。
 */
async function performSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<void> {
  if (!accessToken) {
    throw new Error("No access token found for user");
  }

  // GraphQL の集計データと Events API の最近のイベントを並列に取得する。
  // Events API は失敗しても同期全体を止めないよう、空配列にフォールバックする。
  const [githubData, recentEvents] = await Promise.all([
    fetchAllGitHubData(accessToken, username),
    fetchUserEvents(accessToken, username)
      .then((events) => parseUserEvents(events))
      .catch((err) => {
        console.error("Events API fetch/parse failed (fallback to empty):", err);
        return [];
      }),
  ]);

  // 集計済み活動を DB 保存用の形に変換
  const activitiesForDB = githubData.activities.map((a) => ({
    userId,
    activityDate: a.activityDate,
    repositoryName: a.repositoryName,
    isOwnRepo: a.isOwnRepo,
    actionType: a.actionType,
    count: a.count,
  }));

  await batchUpsertActivities(activitiesForDB);

  // 最近の活動イベントを user_events に保存（github_event_id で冪等）
  const eventsForDB = recentEvents.map((e) => ({
    userId,
    githubEventId: e.githubEventId,
    actionType: e.actionType,
    repositoryName: e.repositoryName,
    title: e.title,
    exp: e.exp,
    occurredAt: e.occurredAt,
  }));

  await batchUpsertUserEvents(eventsForDB);

  // 整合性を保つため、サマリーは DB から取り直す
  const summary = await getActivitySummary(userId);

  // 後処理コールバックを実行（キャラクター・村の生成など）
  if (onSyncComplete) {
    try {
      await onSyncComplete(userId, username, summary);
    } catch (err) {
      console.error("Post-sync callback error:", err);
      // コールバックが失敗しても同期自体は失敗扱いにしない
    }
  }

  // 同期ステータスを「完了」に更新
  syncStatusMap.set(userId, {
    status: "completed",
    message: "Sync completed successfully",
    summary,
  });
}

/**
 * 既にデータを持つユーザー向けに再同期（リフレッシュ）をトリガーする。
 * GitHub データを再取得して DB を更新する。
 * ダッシュボードの「更新」ボタンやバックグラウンド同期から利用される。
 */
export async function triggerRefreshSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<SyncStatus> {
  // 既に同期中なら現在のステータスをそのまま返す
  const currentStatus = syncStatusMap.get(userId);
  if (currentStatus?.status === "syncing") {
    return currentStatus;
  }

  // ステータスを「同期中」に設定
  const syncingStatus: SyncStatus = {
    status: "syncing",
    message: "Refreshing GitHub data...",
  };
  syncStatusMap.set(userId, syncingStatus);

  // バックグラウンドで再同期を開始
  performSync(userId, accessToken, username, onSyncComplete).catch((error) => {
    console.error(`Refresh failed for user ${userId}:`, error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    syncStatusMap.set(userId, {
      status: "error",
      message: `Refresh failed: ${errorMessage}`,
    });
  });

  return syncingStatus;
}

/**
 * ユーザーの活動サマリーを DB から取得する。
 */
export async function getUserActivitySummary(
  userId: string
): Promise<ActivitySummary> {
  return getActivitySummary(userId);
}

/**
 * ユーザーの活動をリポジトリ単位で集計して取得する。
 */
export async function getUserRepositoryActivities(userId: string) {
  return getActivitiesByRepository(userId);
}

/**
 * コントリビューショングラフ用のカレンダーデータを取得する。
 */
export async function getUserContributionCalendar(userId: string) {
  return getContributionCalendar(userId);
}

/**
 * 草グラフの年セレクター用に、選択可能な年のリスト（新しい年が先頭）を取得する。
 */
export async function getUserContributionYears(userId: string) {
  return getContributionYears(userId);
}

/**
 * ユーザーの現在の連続コントリビューション日数（ストリーク）を取得する。
 */
export async function getUserStreak(userId: string) {
  return getStreakDays(userId);
}

/**
 * ユーザーの最近の活動イベントを取得し、レスポンス用の形に整形して返す。
 * occurred_at の降順で上位 limit 件を返す。
 */
export async function getUserRecentActivities(userId: string, limit = 30) {
  const rows = await getRecentActivities(userId, limit);

  // フロントの RecentActivity 型に合わせ、スネークケースのまま整形して返す。
  // occurred_at は Date か文字列で来るので ISO 文字列に統一する。
  return rows.map((row) => ({
    action_type: row.action_type,
    repository_name: row.repository_name,
    title: row.title,
    exp: Number(row.exp),
    occurred_at:
      row.occurred_at instanceof Date
        ? row.occurred_at.toISOString()
        : String(row.occurred_at),
  }));
}
