import { useQuery } from "@tanstack/react-query";
import { fetchContributions } from "../api/activities.api";

/**
 * ユーザーの貢献カレンダーと連続記録（streak）を取得するフック。
 * 同期（sync）が完了したときだけ有効になる。
 */
export function useContributions(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "contributions"],
    queryFn: fetchContributions,
    enabled,
    retry: 1,
  });
}
