/**
 * 村 Repository 層
 *
 * DB アクセスのみを担当する。Drizzle ORM の db.execute(sql`...`) で生 SQL を書く。
 */

import { db, sql } from "@github-rpg/db";

interface VillageRow {
  id: string;
  user_id: string;
  name: string;
  level: number;
  population: number;
  smithy_level: number;
  research_level: number;
  castle_level: number;
  farm_level: number;
  library_level: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * ユーザーIDから村を1件取得する。該当が無ければ null を返す。
 */
export async function findVillageByUserId(
  userId: string
): Promise<VillageRow | null> {
  const result = await db.execute(sql`
    SELECT id, user_id, name, level, population,
           smithy_level, research_level, castle_level, farm_level, library_level,
           created_at, updated_at
    FROM villages
    WHERE user_id = ${userId}
    LIMIT 1
  `);

  const rows = result as unknown as VillageRow[];
  return rows.length > 0 ? rows[0] : null;
}

/**
 * 村レコードを upsert する。
 * そのユーザーの村が既にあれば更新し、無ければ新規作成する。
 */
export async function upsertVillage(params: {
  userId: string;
  name: string;
  level: number;
  population: number;
  smithyLevel: number;
  researchLevel: number;
  castleLevel: number;
  farmLevel: number;
  libraryLevel: number;
}): Promise<VillageRow> {
  const result = await db.execute(sql`
    INSERT INTO villages (user_id, name, level, population, smithy_level, research_level, castle_level, farm_level, library_level)
    VALUES (${params.userId}, ${params.name}, ${params.level}, ${params.population}, ${params.smithyLevel}, ${params.researchLevel}, ${params.castleLevel}, ${params.farmLevel}, ${params.libraryLevel})
    ON CONFLICT (user_id) DO UPDATE SET
      name = EXCLUDED.name,
      level = EXCLUDED.level,
      population = EXCLUDED.population,
      smithy_level = EXCLUDED.smithy_level,
      research_level = EXCLUDED.research_level,
      castle_level = EXCLUDED.castle_level,
      farm_level = EXCLUDED.farm_level,
      library_level = EXCLUDED.library_level,
      updated_at = NOW()
    RETURNING id, user_id, name, level, population, smithy_level, research_level, castle_level, farm_level, library_level, created_at, updated_at
  `);

  const rows = result as unknown as VillageRow[];
  return rows[0];
}
