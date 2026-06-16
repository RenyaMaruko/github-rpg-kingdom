/**
 * ランキング Repository 層
 *
 * DB アクセスのみを担当する。Drizzle ORM の db.execute(sql`...`) で生 SQL を書く。
 * users + characters + villages を JOIN し、全ユーザーのランキング素材を取得する。
 */

import { db, sql } from "@github-rpg/db";

// JOIN 後の1行。順位はまだ付与しておらず、Model 層でソート・採番する
export interface RankingRow {
  user_id: string;
  username: string;
  avatar_url: string;
  job: string;
  level: number; // キャラクターレベル
  village_level: number; // 村レベル
  streak: number; // 連続日数
}

/**
 * 全ユーザーのランキング素材を取得する。
 *
 * users を起点に characters / villages を LEFT JOIN する。
 * （キャラクターや村がまだ生成されていないユーザーがいても落とさず、
 *   その場合は COALESCE で既定値に倒す）
 *
 * 並び順はここでは決めず（順位付けは Model の純粋関数で行う）、
 * 同点時の安定した順序づけのため username 昇順だけは付けておく。
 */
export async function findAllRankingRows(): Promise<RankingRow[]> {
  const result = await db.execute(sql`
    SELECT
      u.id            AS user_id,
      u.username      AS username,
      u.avatar_url    AS avatar_url,
      COALESCE(c.job, 'adventurer')   AS job,
      COALESCE(c.level, 1)            AS level,
      COALESCE(v.level, 1)            AS village_level,
      COALESCE(c.streak, 0)           AS streak
    FROM users u
    LEFT JOIN characters c ON c.user_id = u.id
    LEFT JOIN villages   v ON v.user_id = u.id
    ORDER BY u.username ASC
  `);

  const rows = result as unknown as Array<{
    user_id: string;
    username: string;
    avatar_url: string;
    job: string;
    level: number | string;
    village_level: number | string;
    streak: number | string;
  }>;

  // 集計関数や COALESCE 経由で数値が文字列で来ることがあるため Number に正規化する
  return rows.map((r) => ({
    user_id: r.user_id,
    username: r.username,
    avatar_url: r.avatar_url,
    job: r.job,
    level: Number(r.level),
    village_level: Number(r.village_level),
    streak: Number(r.streak),
  }));
}
