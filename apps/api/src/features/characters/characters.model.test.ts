import { describe, it, expect } from "vitest";
import {
  calculateTotalExp,
  calculateLevel,
  determineJob,
  calculateStats,
  generateCharacterData,
} from "./characters.model";
import type { ActivityInput } from "@github-rpg/shared";

// ============================================================
// calculateTotalExp
// ============================================================

describe("calculateTotalExp", () => {
  it("calculates EXP correctly for each activity type", () => {
    const input: ActivityInput = {
      totalCommits: 1,
      totalPRsCreated: 1,
      totalPRsMerged: 1,
      totalReviews: 1,
      totalIssues: 1,
      ossContributions: 0,
    };

    // Commit: 10 + PR Created: 50 + PR Merged: 100 + Review: 20 + Issue: 30 = 210
    expect(calculateTotalExp(input)).toBe(210);
  });

  it("returns 0 for zero activity", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(0);
  });

  it("correctly applies commit EXP (+10 per commit)", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(1000);
  });

  it("correctly applies PR created EXP (+50 per PR)", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 10,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(500);
  });

  it("correctly applies PR merged EXP (+100 per merge)", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 5,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(500);
  });

  it("correctly applies issue EXP (+30 per issue)", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 10,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(300);
  });

  it("correctly applies review EXP (+20 per review)", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 10,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(calculateTotalExp(input)).toBe(200);
  });

  it("ignores ossContributions in EXP calculation", () => {
    const input: ActivityInput = {
      totalCommits: 10,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 1000,
    };

    expect(calculateTotalExp(input)).toBe(100);
  });
});

// ============================================================
// calculateLevel
// ============================================================

describe("calculateLevel", () => {
  it("returns level 1 for 0 EXP", () => {
    expect(calculateLevel(0)).toBe(1);
  });

  it("returns level 1 for negative EXP", () => {
    expect(calculateLevel(-100)).toBe(1);
  });

  it("returns approximately Lv15 for 100 commits worth of EXP (1000 EXP)", () => {
    const level = calculateLevel(1000);
    expect(level).toBeGreaterThanOrEqual(13);
    expect(level).toBeLessThanOrEqual(17);
    // Exact value should be 15
    expect(level).toBe(15);
  });

  it("returns approximately Lv35 for 1000 commits worth of EXP (10000 EXP)", () => {
    const level = calculateLevel(10000);
    expect(level).toBeGreaterThanOrEqual(33);
    expect(level).toBeLessThanOrEqual(37);
    // Exact value should be 35
    expect(level).toBe(35);
  });

  it("returns approximately Lv55 for 5000 commits worth of EXP (50000 EXP)", () => {
    const level = calculateLevel(50000);
    expect(level).toBeGreaterThanOrEqual(53);
    expect(level).toBeLessThanOrEqual(57);
    // Exact value should be 55
    expect(level).toBe(55);
  });

  it("uses a logarithmic curve (level growth decelerates)", () => {
    const level1 = calculateLevel(1000);
    const level2 = calculateLevel(2000);
    const level3 = calculateLevel(3000);

    const growth1to2 = level2 - level1;
    const growth2to3 = level3 - level2;

    // Logarithmic curve means same delta-EXP produces less level growth at higher EXP
    expect(growth2to3).toBeLessThanOrEqual(growth1to2);
  });

  it("level increases monotonically with EXP", () => {
    const levels = [100, 500, 1000, 5000, 10000, 50000, 100000].map(
      calculateLevel
    );

    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeGreaterThanOrEqual(levels[i - 1]);
    }
  });

  it("never returns less than 1", () => {
    expect(calculateLevel(0)).toBeGreaterThanOrEqual(1);
    expect(calculateLevel(1)).toBeGreaterThanOrEqual(1);
    expect(calculateLevel(10)).toBeGreaterThanOrEqual(1);
  });
});

// ============================================================
// determineJob
// ============================================================

describe("determineJob", () => {
  it("assigns 'warrior' when commits are dominant (>60%)", () => {
    const input: ActivityInput = {
      totalCommits: 800,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalReviews: 20,
      totalIssues: 10,
      ossContributions: 0,
    };

    expect(determineJob(input)).toBe("warrior");
  });

  it("assigns 'sage' when reviews are dominant (>30%)", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalReviews: 200,
      totalIssues: 10,
      ossContributions: 0,
    };

    expect(determineJob(input)).toBe("sage");
  });

  it("assigns 'hero' when OSS contributions are significant (>25%)", () => {
    const input: ActivityInput = {
      totalCommits: 200,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalReviews: 20,
      totalIssues: 10,
      ossContributions: 100, // 100 / (200+50+30+20+10) = 32%
    };

    expect(determineJob(input)).toBe("hero");
  });

  it("assigns 'adventurer' for balanced activity", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 80,
      totalPRsMerged: 60,
      totalReviews: 70,
      totalIssues: 90,
      ossContributions: 0,
    };

    expect(determineJob(input)).toBe("adventurer");
  });

  it("assigns 'adventurer' for issue-focused users", () => {
    const input: ActivityInput = {
      totalCommits: 50,
      totalPRsCreated: 20,
      totalPRsMerged: 10,
      totalReviews: 15,
      totalIssues: 200,
      ossContributions: 0,
    };

    // Issues contribute but commit ratio < 60% and review ratio < 30%
    // and no dominant single category, so adventurer
    expect(determineJob(input)).toBe("adventurer");
  });

  it("assigns 'adventurer' for zero activity", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    expect(determineJob(input)).toBe("adventurer");
  });

  it("prioritizes 'hero' over 'warrior' when both conditions met", () => {
    const input: ActivityInput = {
      totalCommits: 700,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalReviews: 20,
      totalIssues: 10,
      ossContributions: 300, // > 25% of total
    };

    expect(determineJob(input)).toBe("hero");
  });

  it("is a pure function - same input always produces same output", () => {
    const input: ActivityInput = {
      totalCommits: 500,
      totalPRsCreated: 100,
      totalPRsMerged: 50,
      totalReviews: 200,
      totalIssues: 50,
      ossContributions: 10,
    };

    const result1 = determineJob(input);
    const result2 = determineJob(input);
    expect(result1).toBe(result2);
  });
});

// ============================================================
// calculateStats
// ============================================================

describe("calculateStats", () => {
  it("calculates HP based on total activity volume", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalReviews: 20,
      totalIssues: 10,
      ossContributions: 0,
    };

    const stats = calculateStats(input);
    expect(stats.hp).toBeGreaterThan(0);
    // HP = floor(10 + sqrt(210) * 5) = floor(10 + 14.49 * 5) = floor(82.46) = 82
    const total = 100 + 50 + 30 + 20 + 10;
    const expectedHp = Math.floor(10 + Math.sqrt(total) * 5);
    expect(stats.hp).toBe(expectedHp);
  });

  it("calculates attack based on commit count", () => {
    const input: ActivityInput = {
      totalCommits: 400,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    const stats = calculateStats(input);
    // Attack = floor(10 + sqrt(400) * 4) = floor(10 + 20 * 4) = 90
    expect(stats.attack).toBe(90);
  });

  it("calculates intelligence based on review count", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 100,
      totalIssues: 0,
      ossContributions: 0,
    };

    const stats = calculateStats(input);
    // Intelligence = floor(10 + sqrt(100) * 6) = floor(10 + 10 * 6) = 70
    expect(stats.intelligence).toBe(70);
  });

  it("calculates dexterity based on PR count (created + merged)", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 50,
      totalPRsMerged: 50,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    const stats = calculateStats(input);
    // Dexterity = floor(10 + sqrt(100) * 5) = floor(10 + 10 * 5) = 60
    expect(stats.dexterity).toBe(60);
  });

  it("returns base stats (10) for zero activity", () => {
    const input: ActivityInput = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalReviews: 0,
      totalIssues: 0,
      ossContributions: 0,
    };

    const stats = calculateStats(input);
    expect(stats.hp).toBe(10);
    expect(stats.attack).toBe(10);
    expect(stats.intelligence).toBe(10);
    expect(stats.dexterity).toBe(10);
  });

  it("stats increase with higher activity counts", () => {
    const low: ActivityInput = {
      totalCommits: 10,
      totalPRsCreated: 5,
      totalPRsMerged: 3,
      totalReviews: 5,
      totalIssues: 2,
      ossContributions: 0,
    };

    const high: ActivityInput = {
      totalCommits: 1000,
      totalPRsCreated: 500,
      totalPRsMerged: 300,
      totalReviews: 500,
      totalIssues: 200,
      ossContributions: 0,
    };

    const lowStats = calculateStats(low);
    const highStats = calculateStats(high);

    expect(highStats.hp).toBeGreaterThan(lowStats.hp);
    expect(highStats.attack).toBeGreaterThan(lowStats.attack);
    expect(highStats.intelligence).toBeGreaterThan(lowStats.intelligence);
    expect(highStats.dexterity).toBeGreaterThan(lowStats.dexterity);
  });
});

// ============================================================
// generateCharacterData (integration of all pure functions)
// ============================================================

describe("generateCharacterData", () => {
  it("generates complete character data from activity input", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 10,
      totalPRsMerged: 5,
      totalReviews: 10,
      totalIssues: 5,
      ossContributions: 0,
    };

    const character = generateCharacterData(input);

    expect(character).toHaveProperty("level");
    expect(character).toHaveProperty("job");
    expect(character).toHaveProperty("totalExp");
    expect(character).toHaveProperty("hp");
    expect(character).toHaveProperty("attack");
    expect(character).toHaveProperty("intelligence");
    expect(character).toHaveProperty("dexterity");

    expect(character.level).toBeGreaterThanOrEqual(1);
    expect(character.totalExp).toBeGreaterThan(0);
    expect(typeof character.job).toBe("string");
  });

  it("generates consistent results for same input", () => {
    const input: ActivityInput = {
      totalCommits: 500,
      totalPRsCreated: 100,
      totalPRsMerged: 50,
      totalReviews: 200,
      totalIssues: 80,
      ossContributions: 30,
    };

    const result1 = generateCharacterData(input);
    const result2 = generateCharacterData(input);

    expect(result1).toEqual(result2);
  });

  it("is a pure function with no side effects", () => {
    const input: ActivityInput = {
      totalCommits: 100,
      totalPRsCreated: 10,
      totalPRsMerged: 5,
      totalReviews: 10,
      totalIssues: 5,
      ossContributions: 0,
    };

    // Call multiple times - should not change state
    const result1 = generateCharacterData(input);
    const result2 = generateCharacterData(input);
    const result3 = generateCharacterData(input);

    expect(result1).toEqual(result2);
    expect(result2).toEqual(result3);
  });

  it("assigns correct job based on activity pattern", () => {
    // Commit-heavy -> warrior
    const warrior = generateCharacterData({
      totalCommits: 900,
      totalPRsCreated: 10,
      totalPRsMerged: 5,
      totalReviews: 5,
      totalIssues: 5,
      ossContributions: 0,
    });
    expect(warrior.job).toBe("warrior");

    // Review-heavy -> sage
    const sage = generateCharacterData({
      totalCommits: 100,
      totalPRsCreated: 30,
      totalPRsMerged: 20,
      totalReviews: 300,
      totalIssues: 10,
      ossContributions: 0,
    });
    expect(sage.job).toBe("sage");
  });
});
