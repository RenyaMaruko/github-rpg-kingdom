/**
 * Village Repository Layer
 *
 * DB access only. Uses raw SQL via Drizzle ORM's db.execute(sql`...`).
 */

import { db, sql } from "@github-rpg/db";

interface VillageRow {
  id: string;
  user_id: string;
  name: string;
  level: number;
  population: number;
  smithy_level: number;
  house_level: number;
  castle_level: number;
  farm_level: number;
  library_level: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Find village by user ID.
 */
export async function findVillageByUserId(
  userId: string
): Promise<VillageRow | null> {
  const result = await db.execute(sql`
    SELECT id, user_id, name, level, population,
           smithy_level, house_level, castle_level, farm_level, library_level,
           created_at, updated_at
    FROM villages
    WHERE user_id = ${userId}
    LIMIT 1
  `);

  const rows = result as unknown as VillageRow[];
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Upsert a village record.
 * If a village already exists for the user, update it.
 * If not, create a new one.
 */
export async function upsertVillage(params: {
  userId: string;
  name: string;
  level: number;
  population: number;
  smithyLevel: number;
  houseLevel: number;
  castleLevel: number;
  farmLevel: number;
  libraryLevel: number;
}): Promise<VillageRow> {
  const result = await db.execute(sql`
    INSERT INTO villages (user_id, name, level, population, smithy_level, house_level, castle_level, farm_level, library_level)
    VALUES (${params.userId}, ${params.name}, ${params.level}, ${params.population}, ${params.smithyLevel}, ${params.houseLevel}, ${params.castleLevel}, ${params.farmLevel}, ${params.libraryLevel})
    ON CONFLICT (user_id) DO UPDATE SET
      name = EXCLUDED.name,
      level = EXCLUDED.level,
      population = EXCLUDED.population,
      smithy_level = EXCLUDED.smithy_level,
      house_level = EXCLUDED.house_level,
      castle_level = EXCLUDED.castle_level,
      farm_level = EXCLUDED.farm_level,
      library_level = EXCLUDED.library_level,
      updated_at = NOW()
    RETURNING id, user_id, name, level, population, smithy_level, house_level, castle_level, farm_level, library_level, created_at, updated_at
  `);

  const rows = result as unknown as VillageRow[];
  return rows[0];
}
