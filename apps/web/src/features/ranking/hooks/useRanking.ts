import { useQuery } from "@tanstack/react-query";
import type { RankingMetric } from "@github-rpg/shared";
import { fetchRanking } from "../api/ranking.api";

/**
 * 指定指標のランキングを取得するフック。
 * queryKey に metric を含めるため、指標を切り替えるとそれぞれ別キャッシュで再取得される。
 */
export function useRanking(metric: RankingMetric) {
  return useQuery({
    queryKey: ["ranking", metric],
    queryFn: () => fetchRanking(metric),
    retry: 2,
    refetchOnWindowFocus: true,
  });
}
