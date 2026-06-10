/**
 * Village Model Layer - Pure Functions
 *
 * All game rules for village computation are defined here.
 * These functions are pure: no DB access, no side effects.
 * They take data in and return computed results.
 */

import type { ActivitySummary } from "@github-rpg/shared";
import type { BuildingLevels } from "@github-rpg/shared";
import {
  BUILDING_LEVEL_SCALE,
  VILLAGE_LEVEL_DIVISOR,
  POPULATION_PER_PR,
  POPULATION_BASE,
} from "@github-rpg/shared";

// ============================================================
// Building Level Calculation
// ============================================================

/**
 * Calculate a single building's level from an activity count.
 *
 * Uses a logarithmic curve:
 *   level = floor(A * ln(count + 1)) + 1
 *
 * This ensures:
 * - 0 activity -> level 1 (minimum, since ln(1)=0)
 * - Small activity gives a meaningful level (e.g., 10 -> Lv 3-4)
 * - Very high activity doesn't produce astronomically high levels
 * - The curve has diminishing returns (logarithmic growth)
 *
 * Examples with A = 1.2:
 * - count=0   -> floor(1.2 * ln(1))  + 1 = floor(0)    + 1 = 1
 * - count=5   -> floor(1.2 * ln(6))  + 1 = floor(2.15) + 1 = 3
 * - count=10  -> floor(1.2 * ln(11)) + 1 = floor(2.88) + 1 = 3
 * - count=50  -> floor(1.2 * ln(51)) + 1 = floor(4.72) + 1 = 5
 * - count=200 -> floor(1.2 * ln(201))+ 1 = floor(6.36) + 1 = 7
 * - count=1000-> floor(1.2 * ln(1001))+ 1= floor(8.29) + 1 = 9
 * - count=5000-> floor(1.2 * ln(5001))+ 1= floor(10.22)+ 1 = 11
 */
export function calculateBuildingLevel(count: number): number {
  if (count < 0) {
    return 1;
  }
  return Math.floor(BUILDING_LEVEL_SCALE * Math.log(count + 1)) + 1;
}

/**
 * Calculate all building levels from activity summary.
 *
 * Mapping:
 * - Smithy (Blacksmith): commit count
 * - House: PR created count
 * - Castle: PR merged count
 * - Farm: issue resolved count
 * - Library: review count
 */
export function calculateBuildingLevels(
  summary: ActivitySummary
): BuildingLevels {
  return {
    smithy: calculateBuildingLevel(summary.totalCommits),
    house: calculateBuildingLevel(summary.totalPRsCreated),
    castle: calculateBuildingLevel(summary.totalPRsMerged),
    farm: calculateBuildingLevel(summary.totalIssues),
    library: calculateBuildingLevel(summary.totalReviews),
  };
}

// ============================================================
// Village Level Calculation
// ============================================================

/**
 * Calculate the village level from building levels.
 *
 * Village level = floor(sum of all building levels / VILLAGE_LEVEL_DIVISOR) + 1
 *
 * This represents the average development of the village.
 * A village with all buildings at level 5 would be:
 *   floor(25 / 5) + 1 = 6
 */
export function calculateVillageLevel(buildingLevels: BuildingLevels): number {
  const totalBuildingLevels =
    buildingLevels.smithy +
    buildingLevels.house +
    buildingLevels.castle +
    buildingLevels.farm +
    buildingLevels.library;

  return Math.floor(totalBuildingLevels / VILLAGE_LEVEL_DIVISOR) + 1;
}

// ============================================================
// Population Calculation
// ============================================================

/**
 * Calculate the village population.
 *
 * Population is based on PR created count (house building),
 * because PR creation = building houses = more residents.
 *
 * Formula: population = POPULATION_BASE + totalPRsCreated * POPULATION_PER_PR
 *
 * This ensures:
 * - A minimum population of POPULATION_BASE even with no PRs
 * - More PRs = more population (linear growth for simplicity)
 */
export function calculatePopulation(totalPRsCreated: number): number {
  if (totalPRsCreated < 0) {
    return POPULATION_BASE;
  }
  return POPULATION_BASE + totalPRsCreated * POPULATION_PER_PR;
}

// ============================================================
// Village Name Generation
// ============================================================

/**
 * Generate the village name from the user's username.
 *
 * Format: "username Kingdom" (username 王国)
 */
export function generateVillageName(username: string): string {
  return `${username}\u738B\u56FD`; // username王国
}

// ============================================================
// Full Village Data Generation
// ============================================================

/**
 * Generate complete village data from activity summary and username.
 * This is a pure function - no side effects, no DB access.
 */
export function generateVillageData(
  username: string,
  summary: ActivitySummary
): {
  name: string;
  level: number;
  population: number;
  smithyLevel: number;
  houseLevel: number;
  castleLevel: number;
  farmLevel: number;
  libraryLevel: number;
} {
  const buildingLevels = calculateBuildingLevels(summary);
  const villageLevel = calculateVillageLevel(buildingLevels);
  const population = calculatePopulation(summary.totalPRsCreated);
  const name = generateVillageName(username);

  return {
    name,
    level: villageLevel,
    population,
    smithyLevel: buildingLevels.smithy,
    houseLevel: buildingLevels.house,
    castleLevel: buildingLevels.castle,
    farmLevel: buildingLevels.farm,
    libraryLevel: buildingLevels.library,
  };
}
