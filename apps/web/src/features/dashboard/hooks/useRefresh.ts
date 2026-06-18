import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { triggerRefresh, fetchSyncStatus } from "../api/activities.api";
import { trackEvent } from "../../../lib/analytics";

// 同期完了を待つためのポーリング間隔と最大回数（約60秒で打ち切り）
const POLL_INTERVAL = 1500;
const MAX_POLLS = 40;

/**
 * ダッシュボードの「更新」ボタン用フック。
 * GitHub データを取り直し、関連クエリのキャッシュを無効化して再描画させる。
 *
 * 再同期（triggerRefresh）はバックエンドでバックグラウンド実行され、即「syncing」を返す。
 * そのため完了前に再フェッチすると古いデータを取ってしまう。
 * ここでは同期ステータスが completed になるまでポーリングしてから再フェッチする。
 *
 * 定期的な自動同期は行わない（MVP では更新ボタンによる手動同期のみ）。
 */
export function useRefresh() {
  const queryClient = useQueryClient();

  // 再同期を開始し、完了まで待ってから関連キャッシュを無効化する
  const refresh = useCallback(async () => {
    // 再同期を開始（バックグラウンドで走り、すぐ syncing が返る）
    await triggerRefresh();

    // 同期が完了（または失敗）するまでステータスをポーリングする
    for (let i = 0; i < MAX_POLLS; i++) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
      const status = await fetchSyncStatus();
      if (status.status === "completed" || status.status === "error") break;
    }

    // 完了後に関連クエリを無効化し、再フェッチの完了まで待つ
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["activities"] }),
      queryClient.invalidateQueries({ queryKey: ["character"] }),
      queryClient.invalidateQueries({ queryKey: ["village"] }),
    ]);

    // 手動同期を計測
    trackEvent("sync");
  }, [queryClient]);

  return { refresh };
}
