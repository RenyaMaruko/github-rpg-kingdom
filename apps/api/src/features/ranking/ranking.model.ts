/**
 * ランキング Model 層
 *
 * ゲームルール（順位付け）を担う純粋関数。DB アクセスは行わない。
 * 指定された指標で降順ソートし、順位(rank)を付与する。
 */

import type { RankingEntry, RankingMetric } from "@github-rpg/shared";

// 順位付けの入力となる1ユーザー分のデータ（DB 行をキャメルケースに直したもの）
export interface RankingInput {
  userId: string;
  username: string;
  avatarUrl: string;
  job: string;
  level: number;
  villageLevel: number;
  streak: number;
}

/**
 * 指標から、その指標のソートに使う値を取り出す。
 */
function metricValue(input: RankingInput, metric: RankingMetric): number {
  switch (metric) {
    case "level":
      return input.level;
    case "village":
      return input.villageLevel;
    case "streak":
      return input.streak;
  }
}

/**
 * 全ユーザーを指定指標で降順ソートし、順位を付けて RankingEntry 配列を返す純粋関数。
 *
 * - selfUserId に一致する行には isSelf=true を立てる
 * - 同点時は安定したソートにするため username 昇順をタイブレークに使う
 *   （同点でも常に同じ順序になり、順位 rank も決定的になる）
 * - 順位は配列の並び順そのまま（1始まりの連番）で付与する
 */
export function rankUsers(
  inputs: RankingInput[],
  metric: RankingMetric,
  selfUserId: string
): RankingEntry[] {
  // 元配列を壊さないようコピーしてからソートする
  const sorted = [...inputs].sort((a, b) => {
    // まず指標の値で降順
    const diff = metricValue(b, metric) - metricValue(a, metric);
    if (diff !== 0) return diff;
    // 同点なら username 昇順で安定化（決定的な順位にする）
    return a.username.localeCompare(b.username);
  });

  // 並び順そのままに 1 始まりの順位を付与する
  return sorted.map((input, index) => ({
    rank: index + 1,
    username: input.username,
    avatarUrl: input.avatarUrl,
    job: input.job,
    level: input.level,
    villageLevel: input.villageLevel,
    streak: input.streak,
    isSelf: input.userId === selfUserId,
  }));
}
