import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { triggerRefresh } from "../api/activities.api";

/**
 * ダッシュボードの「更新」ボタン用フック。
 * GitHub データを取り直し、関連クエリのキャッシュを無効化して再描画させる。
 *
 * 定期的な自動同期は行わない（MVP では更新ボタンによる手動同期のみ）。
 * サイトを開いていない間も最新化する仕組みは Phase2 の Webhook で導入する。
 */
export function useRefresh() {
  const queryClient = useQueryClient();

  // GitHub データを再取得し、関連キャッシュをまとめて無効化する
  const refresh = useCallback(async () => {
    await triggerRefresh();
    // 関連クエリを全て無効化して再フェッチさせる
    queryClient.invalidateQueries({ queryKey: ["activities"] });
    queryClient.invalidateQueries({ queryKey: ["character"] });
    queryClient.invalidateQueries({ queryKey: ["village"] });
  }, [queryClient]);

  return { refresh };
}
