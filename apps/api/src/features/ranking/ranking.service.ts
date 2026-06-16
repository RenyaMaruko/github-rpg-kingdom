/**
 * ランキング Service 層
 *
 * Repository（DB 取得）と Model（順位付けの純粋関数）の橋渡しを担う。
 */

import type { RankingEntry, RankingMetric } from "@github-rpg/shared";
import { findAllRankingRows } from "./ranking.repository";
import { rankUsers, type RankingInput } from "./ranking.model";

/**
 * 全ユーザーのランキングを取得する。
 *
 * 処理の流れ:
 * 1. Repository から全ユーザーのランキング素材（JOIN 済み）を取得
 * 2. DB 行（スネークケース）を Model 用の入力（キャメルケース）に変換
 * 3. Model の純粋関数で指定指標の降順ソート + 順位付けを行う
 *
 * selfUserId に一致する行には isSelf=true が立つ。
 */
export async function getRanking(
  metric: RankingMetric,
  selfUserId: string
): Promise<RankingEntry[]> {
  // 全ユーザーの素材を取得
  const rows = await findAllRankingRows();

  // DB 行を Model 用の入力に変換
  const inputs: RankingInput[] = rows.map((row) => ({
    userId: row.user_id,
    username: row.username,
    avatarUrl: row.avatar_url,
    job: row.job,
    level: row.level,
    villageLevel: row.village_level,
    streak: row.streak,
  }));

  // 純粋関数で順位付け
  return rankUsers(inputs, metric, selfUserId);
}
