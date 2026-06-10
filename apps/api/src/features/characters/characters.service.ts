/**
 * Character Service Layer
 *
 * Orchestrates character generation and retrieval.
 * Coordinates between Model (pure functions) and Repository (DB access).
 */

import type { ActivityInput, Character } from "@github-rpg/shared";
import { generateCharacterData } from "./characters.model";
import {
  findCharacterByUserId,
  upsertCharacter,
  getOssContributionCount,
} from "./characters.repository";

/**
 * Get the character for a user.
 * Returns null if no character exists yet.
 */
export async function getCharacter(
  userId: string
): Promise<Character | null> {
  const row = await findCharacterByUserId(userId);
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    level: row.level,
    job: row.job as Character["job"],
    totalExp: row.total_exp,
    hp: row.hp,
    attack: row.attack,
    intelligence: row.intelligence,
    dexterity: row.dexterity,
  };
}

/**
 * Generate or update a character from activity summary data.
 *
 * This is called after data sync completes.
 * The activitySummary and ossContributions are passed in from the caller
 * to avoid cross-feature imports.
 *
 * Flow:
 * 1. Build ActivityInput from summary + OSS data
 * 2. Call Model layer (pure functions) to calculate character data
 * 3. Save to DB via Repository layer
 */
export async function generateOrUpdateCharacter(
  userId: string,
  activitySummary: {
    totalCommits: number;
    totalPRsCreated: number;
    totalPRsMerged: number;
    totalReviews: number;
    totalIssues: number;
  }
): Promise<Character> {
  // Get OSS contribution count from repository
  const ossContributions = await getOssContributionCount(userId);

  // Build activity input for model calculations
  const input: ActivityInput = {
    ...activitySummary,
    ossContributions,
  };

  // Calculate character data using pure model functions
  const characterData = generateCharacterData(input);

  // Save to DB
  const row = await upsertCharacter({
    userId,
    ...characterData,
  });

  return {
    id: row.id,
    userId: row.user_id,
    level: row.level,
    job: row.job as Character["job"],
    totalExp: row.total_exp,
    hp: row.hp,
    attack: row.attack,
    intelligence: row.intelligence,
    dexterity: row.dexterity,
  };
}
