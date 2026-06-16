import { client } from "../../../lib/api-client";
import type { RankingMetric, RankingResponse } from "@github-rpg/shared";

/**
 * 指定指標のランキングを取得する。
 * サーバー側で全ユーザーをソート・順位付けした結果を返す。
 */
export async function fetchRanking(
  metric: RankingMetric
): Promise<RankingResponse> {
  const res = await client.rankings.$get({ query: { metric } });

  // 異常系はエラーとして投げる（401 は api-client 側でログインへ誘導される）
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return (await res.json()) as RankingResponse;
}
