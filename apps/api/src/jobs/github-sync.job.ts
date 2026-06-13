import { db, sql } from "@github-rpg/db";
import { decrypt } from "../infrastructure/auth/encryption";
import { fetchAllGitHubData } from "../infrastructure/github/github.fetcher";
import {
  fetchUserEvents,
  parseUserEvents,
} from "../infrastructure/github/github.events";
import {
  batchUpsertActivities,
  batchUpsertUserEvents,
  getActivitySummary,
} from "../features/activities/activities.repository";
import type { ActivitySummary } from "@github-rpg/shared";

/**
 * バックグラウンド同期の実行間隔（ミリ秒）。
 * デフォルト: 30分。
 */
const SYNC_INTERVAL_MS = 30 * 60 * 1000;

/**
 * 次の同期を許可するまでに必要な、前回同期からの最小経過時間。
 * 過剰な API 呼び出しを防ぐための間隔。
 * デフォルト: 15分。
 */
const MIN_SYNC_GAP_MINUTES = 15;

/**
 * 同期完了後の処理（キャラクター・村の更新）を表すコールバックの型。
 */
type OnSyncComplete = (
  userId: string,
  username: string,
  summary: ActivitySummary
) => Promise<void>;

// 同期タイマーと同期完了コールバックをモジュール内で保持する
let syncTimer: ReturnType<typeof setInterval> | null = null;
let onSyncCompleteCallback: OnSyncComplete | undefined;

/**
 * バックグラウンド同期の対象となるユーザーを取得する。
 * アクセストークンを持ち、かつ最後の更新が MIN_SYNC_GAP_MINUTES より前
 * （または一度も活動データが無い）ユーザーを返す。
 */
async function getEligibleUsers(): Promise<
  Array<{
    id: string;
    username: string;
    access_token: string;
  }>
> {
  // トークンがあり、かつ前回更新から一定時間経過した（または未同期の）ユーザーを最大10件抽出
  const result = await db.execute(sql`
    SELECT u.id, u.username, u.access_token
    FROM users u
    WHERE u.access_token IS NOT NULL
    AND (
      u.updated_at < NOW() - INTERVAL '${sql.raw(String(MIN_SYNC_GAP_MINUTES))} minutes'
      OR NOT EXISTS (
        SELECT 1 FROM user_activities ua WHERE ua.user_id = u.id
      )
    )
    LIMIT 10
  `);

  // 念のためトークンが空の行を除外して返す
  return (result as unknown as Array<{
    id: string;
    username: string;
    access_token: string;
  }>).filter((row) => row.access_token);
}

/**
 * 単一ユーザーの GitHub データを同期する。
 * 取得 → DB 保存 → タイムスタンプ更新 → 同期後コールバック の順に処理する。
 * 1ユーザーの失敗が全体を止めないよう、エラーはここで捕捉してログに留める。
 */
async function syncUser(
  userId: string,
  username: string,
  encryptedToken: string
): Promise<void> {
  try {
    // 暗号化トークンを復号。取り出せなければスキップ
    const accessToken = decrypt(encryptedToken);
    if (!accessToken) {
      console.warn(`[BGSync] No valid token for user ${username}`);
      return;
    }

    console.log(`[BGSync] Syncing data for user ${username}...`);

    // GraphQL の集計データと Events API の最近のイベントを並列に取得する。
    // Events API は失敗しても同期全体を止めないよう、空配列にフォールバックする。
    const [githubData, recentEvents] = await Promise.all([
      fetchAllGitHubData(accessToken, username),
      fetchUserEvents(accessToken, username)
        .then((events) => parseUserEvents(events))
        .catch((err) => {
          console.error(
            `[BGSync] Events API failed for ${username} (fallback to empty):`,
            err instanceof Error ? err.message : err
          );
          return [];
        }),
    ]);

    // DB の形式に整形して活動データを保存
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

    // ユーザーの updated_at を現在時刻に更新（次回同期の判定に使う）
    await db.execute(sql`
      UPDATE users SET updated_at = NOW() WHERE id = ${userId}
    `);

    // サマリーを取得し、同期完了コールバック（キャラクター・村の更新）を実行
    if (onSyncCompleteCallback) {
      const summary = await getActivitySummary(userId);
      await onSyncCompleteCallback(userId, username, summary);
    }

    console.log(`[BGSync] Completed sync for user ${username}`);
  } catch (error) {
    console.error(
      `[BGSync] Failed to sync user ${username}:`,
      error instanceof Error ? error.message : error
    );
  }
}

/**
 * バックグラウンド同期を1サイクル実行する。
 * レートリミットを避けるため、対象ユーザーを逐次（直列）処理する。
 */
async function runSyncCycle(): Promise<void> {
  console.log("[BGSync] Starting background sync cycle...");

  try {
    const users = await getEligibleUsers();

    // 対象ユーザーがいなければ何もしない
    if (users.length === 0) {
      console.log("[BGSync] No users eligible for sync");
      return;
    }

    console.log(`[BGSync] Found ${users.length} users to sync`);

    // 1ユーザーずつ順番に同期
    for (const user of users) {
      await syncUser(user.id, user.username, user.access_token);
    }

    console.log("[BGSync] Background sync cycle completed");
  } catch (error) {
    console.error(
      "[BGSync] Sync cycle error:",
      error instanceof Error ? error.message : error
    );
  }
}

/**
 * バックグラウンド同期のタイマーを開始する。
 * 定期的に実行することでユーザーデータを最新に保ち、
 * 取りこぼした活動を拾い直す。
 */
export function startBackgroundSync(callback?: OnSyncComplete): void {
  // 二重起動を防止
  if (syncTimer) {
    console.log("[BGSync] Background sync already running");
    return;
  }

  onSyncCompleteCallback = callback;

  console.log(
    `[BGSync] Starting background sync (interval: ${SYNC_INTERVAL_MS / 1000}s)`
  );

  // サーバー起動直後の負荷を避けるため、少し遅らせて最初のサイクルを実行
  setTimeout(() => {
    runSyncCycle();
  }, 10_000);

  // 以降は一定間隔で繰り返し実行
  syncTimer = setInterval(() => {
    runSyncCycle();
  }, SYNC_INTERVAL_MS);
}

/**
 * バックグラウンド同期のタイマーを停止する。
 */
export function stopBackgroundSync(): void {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
    console.log("[BGSync] Background sync stopped");
  }
}
