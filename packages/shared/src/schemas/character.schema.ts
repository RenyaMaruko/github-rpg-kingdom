import { z } from "zod";

/**
 * Job types available in the game.
 */
export const JobTypeSchema = z.enum([
  "warrior",    // Warrior (Senshi) - commit-heavy users
  "sage",       // Sage (Kenja) - review-heavy users
  "adventurer", // Adventurer (Boukensha) - balanced / issue-heavy users
  "hero",       // Hero (Yuusha) - OSS contributors
]);

export type JobType = z.infer<typeof JobTypeSchema>;

/**
 * Job display names in English.
 */
export const JOB_DISPLAY_NAMES: Record<JobType, string> = {
  warrior: "Warrior",
  sage: "Sage",
  adventurer: "Adventurer",
  hero: "Hero",
};

/**
 * Job display names in Japanese (for mock-matching).
 */
export const JOB_DISPLAY_NAMES_JA: Record<JobType, string> = {
  warrior: "\u6226\u58EB",      // 戦士
  sage: "\u8CE2\u8005",          // 賢者
  adventurer: "\u5192\u967A\u8005", // 冒険者
  hero: "\u52C7\u8005",          // 勇者
};

/**
 * Character stats schema.
 */
export const CharacterStatsSchema = z.object({
  hp: z.number(),
  attack: z.number(),
  intelligence: z.number(),
  dexterity: z.number(),
});

export type CharacterStats = z.infer<typeof CharacterStatsSchema>;

/**
 * Full character schema as returned from API.
 */
export const CharacterSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  level: z.number(),
  job: JobTypeSchema,
  totalExp: z.number(),
  hp: z.number(),
  attack: z.number(),
  intelligence: z.number(),
  dexterity: z.number(),
});

export type Character = z.infer<typeof CharacterSchema>;

/**
 * Experience points configuration.
 */
export const EXP_TABLE = {
  commit: 10,
  pr_created: 50,
  pr_merged: 100,
  issue: 30,
  review: 20,
} as const;

/**
 * Level calculation constants.
 *
 * Formula: level = round(A * ln(totalExp + B) + C)
 *
 * Calibration targets:
 * - 100 commits (~1,000 EXP) -> Lv 15
 * - 1,000 commits (~10,000 EXP) -> Lv 35
 * - 5,000 commits (~50,000 EXP) -> Lv 55
 *
 * These constants are derived by solving the 3-point system and shared
 * between backend (characters.model.ts) and frontend (CharacterCard.tsx)
 * to ensure consistent level/EXP calculations.
 */
const _LEVEL_B = 50_000_000 / 31_000;
const _LEVEL_A = 20 / (Math.log(10000 + _LEVEL_B) - Math.log(1000 + _LEVEL_B));
const _LEVEL_C = 15 - _LEVEL_A * Math.log(1000 + _LEVEL_B);

export const LEVEL_CONSTANTS = {
  A: _LEVEL_A,
  B: _LEVEL_B,
  C: _LEVEL_C,
};

/**
 * Activity summary input for character calculations.
 */
export const ActivityInputSchema = z.object({
  totalCommits: z.number(),
  totalPRsCreated: z.number(),
  totalPRsMerged: z.number(),
  totalReviews: z.number(),
  totalIssues: z.number(),
  ossContributions: z.number(), // contributions to repos not owned by user
});

export type ActivityInput = z.infer<typeof ActivityInputSchema>;
