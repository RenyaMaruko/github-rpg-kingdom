/**
 * Village Service Layer
 *
 * Orchestrates village generation and retrieval.
 * Coordinates between Model (pure functions) and Repository (DB access).
 */

import type { Village, ActivitySummary } from "@github-rpg/shared";
import { generateVillageData } from "./villages.model";
import { findVillageByUserId, upsertVillage } from "./villages.repository";

/**
 * Get the village for a user.
 * Returns null if no village exists yet.
 */
export async function getVillage(userId: string): Promise<Village | null> {
  const row = await findVillageByUserId(userId);
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    level: row.level,
    population: row.population,
    smithyLevel: row.smithy_level,
    houseLevel: row.house_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}

/**
 * Generate or update a village from activity summary data.
 *
 * This is called after data sync completes.
 * The activitySummary and username are passed in from the caller
 * to avoid cross-feature imports.
 *
 * Flow:
 * 1. Call Model layer (pure functions) to calculate village data
 * 2. Save to DB via Repository layer
 */
export async function generateOrUpdateVillage(
  userId: string,
  username: string,
  activitySummary: ActivitySummary
): Promise<Village> {
  // Calculate village data using pure model functions
  const villageData = generateVillageData(username, activitySummary);

  // Save to DB
  const row = await upsertVillage({
    userId,
    ...villageData,
  });

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    level: row.level,
    population: row.population,
    smithyLevel: row.smithy_level,
    houseLevel: row.house_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}
