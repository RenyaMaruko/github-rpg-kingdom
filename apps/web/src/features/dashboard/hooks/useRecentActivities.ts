import { useQuery } from "@tanstack/react-query";
import { fetchRecentActivities } from "../api/activities.api";

/**
 * ユーザーの最近の活動を取得するフック。
 * 同期（sync）が完了したときだけ有効になる。
 */
export function useRecentActivities(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "recent"],
    queryFn: fetchRecentActivities,
    enabled,
    retry: 1,
  });
}
