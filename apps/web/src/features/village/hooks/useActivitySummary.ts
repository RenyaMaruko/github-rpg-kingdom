import { useQuery } from "@tanstack/react-query";
import { fetchActivitySummary } from "../api/activity-summary.api";

/**
 * 村画面用の活動サマリー取得フック。
 *
 * 建物詳細で「元になっている活動数」を表示するために使う。
 * ダッシュボードと同じ queryKey を使うことでキャッシュを共有し、
 * 既に取得済みなら追加のリクエストを発生させない。
 */
export function useActivitySummary(enabled: boolean = true) {
  return useQuery({
    queryKey: ["activities", "summary"],
    queryFn: fetchActivitySummary,
    enabled,
    retry: 1,
  });
}
