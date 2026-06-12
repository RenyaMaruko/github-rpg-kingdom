import { useQuery } from "@tanstack/react-query";
import { fetchActivitySummary } from "../api/activities.api";

/**
 * ユーザーの活動サマリーを取得するフック。
 * 同期（sync）が完了したときだけ有効になる。
 */
export function useActivitySummary(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "summary"],
    queryFn: fetchActivitySummary,
    enabled,
    retry: 1,
  });
}
