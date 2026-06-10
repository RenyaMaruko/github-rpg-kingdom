import { z } from "zod";

/**
 * Building types in the village.
 * Each building corresponds to a type of GitHub activity.
 */
export const BuildingTypeSchema = z.enum([
  "smithy",   // Blacksmith (Kajiya) - based on commit count
  "house",    // House (Ie) - based on PR created count
  "castle",   // Castle (Shiro) - based on PR merged count
  "farm",     // Farm (Noujou) - based on issue resolved count
  "library",  // Library (Toshokan) - based on review count
]);

export type BuildingType = z.infer<typeof BuildingTypeSchema>;

/**
 * Display names for buildings in English.
 */
export const BUILDING_DISPLAY_NAMES: Record<BuildingType, string> = {
  smithy: "Smithy",
  house: "House",
  castle: "Castle",
  farm: "Farm",
  library: "Library",
};

/**
 * Display names for buildings in Japanese.
 */
export const BUILDING_DISPLAY_NAMES_JA: Record<BuildingType, string> = {
  smithy: "\u935B\u51B6\u5C4B",  // 鍛冶屋
  house: "\u5BB6",                // 家
  castle: "\u57CE",               // 城
  farm: "\u8FB2\u5834",           // 農場
  library: "\u56F3\u66F8\u9928",  // 図書館
};

/**
 * Building levels schema.
 */
export const BuildingLevelsSchema = z.object({
  smithy: z.number(),
  house: z.number(),
  castle: z.number(),
  farm: z.number(),
  library: z.number(),
});

export type BuildingLevels = z.infer<typeof BuildingLevelsSchema>;

/**
 * Full village schema as returned from API.
 */
export const VillageSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string(),
  level: z.number(),
  population: z.number(),
  smithyLevel: z.number(),
  houseLevel: z.number(),
  castleLevel: z.number(),
  farmLevel: z.number(),
  libraryLevel: z.number(),
});

export type Village = z.infer<typeof VillageSchema>;

/**
 * Village building level calculation constants.
 *
 * Building level uses a logarithmic curve:
 *   level = floor(A * ln(count + 1)) + 1
 *
 * Where A is a scaling factor.
 *
 * This ensures:
 * - 0 activity -> level 1 (minimum)
 * - Small activity still gives a meaningful level
 * - Very high activity doesn't produce astronomically high levels
 *
 * Calibration targets (approximate):
 * - 10 count -> Lv 3
 * - 50 count -> Lv 5
 * - 200 count -> Lv 7
 * - 1000 count -> Lv 9
 * - 5000 count -> Lv 11
 */
export const BUILDING_LEVEL_SCALE = 1.2;

/**
 * Village level constants.
 *
 * Village level = floor(sum of all building levels / 5) + 1
 * This means the village level is the average building level, rounded down, plus 1.
 */
export const VILLAGE_LEVEL_DIVISOR = 5;

/**
 * Population base per house level.
 * Population = PR created count * POPULATION_PER_PR
 * with a minimum population of 1.
 */
export const POPULATION_PER_PR = 2;
export const POPULATION_BASE = 5;
