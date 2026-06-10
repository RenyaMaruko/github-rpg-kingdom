/**
 * Character Repository Layer
 *
 * DB access only. Uses raw SQL via Drizzle ORM's db.execute(sql`...`).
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
  created_at: Date;
  updated_at: Date;
}

/**
 * Find character by user ID.
 */
export async function findCharacterByUserId(
  userId: string
): Promise<CharacterRow | null> {
  const result = await db.execute(sql`
    SELECT id, user_id, level, job, total_exp, hp, attack, intelligence, dexterity, created_at, updated_at
    FROM characters
    WHERE user_id = ${userId}
    LIMIT 1
  `);

  const rows = result as unknown as CharacterRow[];
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Upsert a character record.
 * If a character already exists for the user, update it.
 * If not, create a new one.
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
}): Promise<CharacterRow> {
  const result = await db.execute(sql`
    INSERT INTO characters (user_id, level, job, total_exp, hp, attack, intelligence, dexterity)
    VALUES (${params.userId}, ${params.level}, ${params.job}, ${params.totalExp}, ${params.hp}, ${params.attack}, ${params.intelligence}, ${params.dexterity})
    ON CONFLICT (user_id) DO UPDATE SET
      level = EXCLUDED.level,
      job = EXCLUDED.job,
      total_exp = EXCLUDED.total_exp,
      hp = EXCLUDED.hp,
      attack = EXCLUDED.attack,
      intelligence = EXCLUDED.intelligence,
      dexterity = EXCLUDED.dexterity,
      updated_at = NOW()
    RETURNING id, user_id, level, job, total_exp, hp, attack, intelligence, dexterity, created_at, updated_at
  `);

  const rows = result as unknown as CharacterRow[];
  return rows[0];
}

/**
 * Get OSS contribution count for a user.
 * OSS contributions = activities on repositories not owned by the user.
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
