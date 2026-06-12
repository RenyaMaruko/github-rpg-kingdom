import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { triggerRefresh } from "../api/activities.api";

/**
 * バックグラウンドでデータを再取得する間隔（ミリ秒）。
 * デフォルトは5分。
 */
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/**
 * ダッシュボード表示中に、GitHub データを定期的にバックグラウンドで
 * 再取得するフック。手動でページをリロードしなくても、ダッシュボードが
 * 常に最新の状態に保たれるようにする。
 *
 * 再取得の流れ:
 * 1. POST /activities/refresh を呼んで GitHub データを取り直す
 * 2. TanStack Query のキャッシュを無効化し、各コンポーネントを新しいデータで再描画させる
 *
 * enabled でバックグラウンド同期の有効/無効を切り替える。
 */
export function useBackgroundSync(enabled: boolean) {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 実際の再取得処理。リフレッシュ後に関連キャッシュをまとめて無効化する
  const doRefresh = useCallback(async () => {
    try {
      await triggerRefresh();
      // 関連クエリを全て無効化して再フェッチさせる
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["character"] });
      queryClient.invalidateQueries({ queryKey: ["village"] });
    } catch (error) {
      // バックグラウンド更新の失敗は致命的ではないので、ログだけ残して続行する
      console.warn("[BGSync] Background refresh failed:", error);
    }
  }, [queryClient]);

  useEffect(() => {
    // 無効化されたら走っているタイマーを止める
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // 定期的な再取得を開始する
    intervalRef.current = setInterval(doRefresh, REFRESH_INTERVAL_MS);

    // アンマウント・依存変更時にタイマーを片付ける
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, doRefresh]);

  return { refresh: doRefresh };
}
