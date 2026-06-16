/**
 * キャラクター Repository 層
 *
 * DB アクセスのみを担当する。Drizzle ORM の db.execute(sql`...`) で生 SQL を書く。
 */

import { db, sql } from "@github-rpg/db";

interface CharacterRow {
  id: string;
  user_id: string;
  level: number;
  job: string;
  total_exp: number;
  hp: number;
  attack: number;
  intelligence: number;
  dexterity: number;
  streak: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * ユーザーIDからキャラクターを1件取得する。該当が無ければ null を返す。
 */
export async function findCharacterByUserId(
  userId: string
): Promise<CharacterRow | null> {
  const result = await db.execute(sql`
    SELECT id, user_id, level, job, total_exp, hp, attack, intelligence, dexterity, streak, created_at, updated_at
    FROM characters
    WHERE user_id = ${userId}
    LIMIT 1
  `);

  const rows = result as unknown as CharacterRow[];
  return rows.length > 0 ? rows[0] : null;
}

/**
 * キャラクターレコードを upsert する。
 * そのユーザーのキャラクターが既にあれば更新し、無ければ新規作成する。
 */
export async function upsertCharacter(params: {
  userId: string;
  level: number;
  job: string;
  totalExp: number;
  hp: number;
  attack: number;
  intelligence: number;
  dexterity: number;
  streak: number;
}): Promise<CharacterRow> {
  const result = await db.execute(sql`
    INSERT INTO characters (user_id, level, job, total_exp, hp, attack, intelligence, dexterity, streak)
    VALUES (${params.userId}, ${params.level}, ${params.job}, ${params.totalExp}, ${params.hp}, ${params.attack}, ${params.intelligence}, ${params.dexterity}, ${params.streak})
    ON CONFLICT (user_id) DO UPDATE SET
      level = EXCLUDED.level,
      job = EXCLUDED.job,
      total_exp = EXCLUDED.total_exp,
      hp = EXCLUDED.hp,
      attack = EXCLUDED.attack,
      intelligence = EXCLUDED.intelligence,
      dexterity = EXCLUDED.dexterity,
      streak = EXCLUDED.streak,
      updated_at = NOW()
    RETURNING id, user_id, level, job, total_exp, hp, attack, intelligence, dexterity, streak, created_at, updated_at
  `);

  const rows = result as unknown as CharacterRow[];
  return rows[0];
}

/**
 * ユーザーの OSS コントリビューション件数を取得する。
 * OSS コントリビューション = 本人が所有していないリポジトリでの活動。
 */
export async function getOssContributionCount(
  userId: string
): Promise<number> {
  const result = await db.execute(sql`
    SELECT COALESCE(SUM(count), 0) AS oss_count
    FROM user_activities
    WHERE user_id = ${userId} AND is_own_repo = false
  `);

  const row = result[0] as unknown as { oss_count: string };
  return Number(row.oss_count);
}
