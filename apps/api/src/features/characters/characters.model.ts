/**
 * Character Model Layer - Pure Functions
 *
 * All game rules for character generation are defined here.
 * These functions are pure: no DB access, no side effects.
 * They take data in and return computed results.
 */

import type { ActivityInput, JobType, CharacterStats } from "@github-rpg/shared";
import { EXP_TABLE, LEVEL_CONSTANTS } from "@github-rpg/shared";

// ============================================================
// Experience & Level Calculation
// ============================================================

/**
 * Calculate total experience points from activity counts.
 *
 * EXP table:
 * - Commit: +10
 * - PR created: +50
 * - PR merged: +100
 * - Issue resolved: +30
 * - Review: +20
 */
export function calculateTotalExp(input: ActivityInput): number {
  return (
    input.totalCommits * EXP_TABLE.commit +
    input.totalPRsCreated * EXP_TABLE.pr_created +
    input.totalPRsMerged * EXP_TABLE.pr_merged +
    input.totalIssues * EXP_TABLE.issue +
    input.totalReviews * EXP_TABLE.review
  );
}

/**
 * Calculate character level from total experience points using a logarithmic curve.
 *
 * Calibration targets:
 * - 100 commits (~1,000 EXP) -> Lv 15
 * - 1,000 commits (~10,000 EXP) -> Lv 35
 * - 5,000 commits (~50,000 EXP) -> Lv 55
 *
 * Formula: level = round(A * ln(totalExp + B) + C)
 *
 * Constants derived by solving the 3-point system:
 *   15 = A * ln(1000 + B) + C
 *   35 = A * ln(10000 + B) + C
 *   55 = A * ln(50000 + B) + C
 *
 * Solving: B = 50_000_000 / 31_000 (~1612.9),
 *          A = 20 / (ln(10000+B) - ln(1000+B)) (~13.408),
 *          C = 15 - A * ln(1000+B) (~-90.496)
 */
export function calculateLevel(totalExp: number): number {
  if (totalExp <= 0) {
    return 1;
  }

  const rawLevel = Math.round(
    LEVEL_CONSTANTS.A * Math.log(totalExp + LEVEL_CONSTANTS.B) + LEVEL_CONSTANTS.C
  );
  return Math.max(1, rawLevel);
}

// ============================================================
// Job Determination
// ============================================================

/**
 * Determine the character's job based on activity ratios.
 *
 * Rules:
 * - "warrior"    : commits are dominant (> 60% of total weighted activity)
 * - "sage"       : reviews are dominant (> 30% of total weighted activity)
 * - "hero"       : OSS contributions are significant (> 25% of total activity count)
 * - "adventurer" : balanced / issue-focused (default)
 *
 * The thresholds are designed so that:
 * - A user who mostly commits gets "warrior"
 * - A user who does lots of code reviews gets "sage"
 * - A user who contributes to others' repos gets "hero"
 * - A balanced user or issue-focused user gets "adventurer"
 */
export function determineJob(input: ActivityInput): JobType {
  const totalActivity =
    input.totalCommits +
    input.totalPRsCreated +
    input.totalPRsMerged +
    input.totalReviews +
    input.totalIssues;

  // No activity: default to adventurer
  if (totalActivity === 0) {
    return "adventurer";
  }

  const commitRatio = input.totalCommits / totalActivity;
  const reviewRatio = input.totalReviews / totalActivity;
  const ossRatio = input.ossContributions / totalActivity;

  // Priority order: hero > sage > warrior > adventurer
  // Hero: OSS contributions are significant
  if (ossRatio > 0.25) {
    return "hero";
  }

  // Sage: reviews are dominant
  if (reviewRatio > 0.30) {
    return "sage";
  }

  // Warrior: commits are dominant
  if (commitRatio > 0.60) {
    return "warrior";
  }

  // Default: adventurer (balanced or issue-focused)
  return "adventurer";
}

// ============================================================
// Status Calculation
// ============================================================

/**
 * Calculate character stats from activity data.
 *
 * - HP: based on total activity volume (broad measure of engagement)
 * - Attack: based on commit count (direct code output)
 * - Intelligence: based on review count (code review wisdom)
 * - Dexterity: based on PR count (crafting pull requests)
 *
 * Stats use a square root curve to provide diminishing returns,
 * preventing stats from becoming astronomically large for very active users.
 * Base stats start at 10 and scale from there.
 */
export function calculateStats(input: ActivityInput): CharacterStats {
  const totalActivity =
    input.totalCommits +
    input.totalPRsCreated +
    input.totalPRsMerged +
    input.totalReviews +
    input.totalIssues;

  return {
    hp: Math.floor(10 + Math.sqrt(totalActivity) * 5),
    attack: Math.floor(10 + Math.sqrt(input.totalCommits) * 4),
    intelligence: Math.floor(10 + Math.sqrt(input.totalReviews) * 6),
    dexterity: Math.floor(10 + Math.sqrt(input.totalPRsCreated + input.totalPRsMerged) * 5),
  };
}

// ============================================================
// Full Character Generation
// ============================================================

/**
 * Generate complete character data from activity input.
 * This is a pure function - no side effects.
 */
export function generateCharacterData(input: ActivityInput): {
  level: number;
  job: JobType;
  totalExp: number;
  hp: number;
  attack: number;
  intelligence: number;
  dexterity: number;
} {
  const totalExp = calculateTotalExp(input);
  const level = calculateLevel(totalExp);
  const job = determineJob(input);
  const stats = calculateStats(input);

  return {
    level,
    job,
    totalExp,
    ...stats,
  };
}
