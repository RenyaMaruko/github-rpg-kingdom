import { describe, it, expect } from "vitest";
import {
  calculateBuildingLevel,
  calculateBuildingLevels,
  calculateVillageLevel,
  calculatePopulation,
  generateVillageName,
  generateVillageData,
} from "./villages.model";
import type { ActivitySummary } from "@github-rpg/shared";
import type { BuildingLevels } from "@github-rpg/shared";

// ============================================================
// calculateBuildingLevel
// ============================================================

describe("calculateBuildingLevel", () => {
  it("returns level 1 for 0 activity", () => {
    expect(calculateBuildingLevel(0)).toBe(1);
  });

  it("returns level 1 for negative activity", () => {
    expect(calculateBuildingLevel(-10)).toBe(1);
  });

  it("uses a logarithmic curve (diminishing returns)", () => {
    const level10 = calculateBuildingLevel(10);
    const level100 = calculateBuildingLevel(100);
    const level1000 = calculateBuildingLevel(1000);
    const level10000 = calculateBuildingLevel(10000);

    // count が10倍になるたびにレベルの増分はほぼ一定になるはず
    const diff1 = level100 - level10;
    const diff2 = level1000 - level100;
    const diff3 = level10000 - level1000;

    // 対数的な伸びでは、入力が掛け算で増えるとレベルは足し算で増える
    // 各差分は近い値になるはず（このスケール係数ではおよそ2-3）
    expect(diff1).toBeGreaterThanOrEqual(1);
    expect(diff2).toBeGreaterThanOrEqual(1);
    expect(diff3).toBeGreaterThanOrEqual(1);

    // 逓減を確認: レベル/count の比率は下がっていく
    // レベルは線形には増えない
    expect(level10000).toBeLessThan(level10 * 100); // 線形ではない
  });

  it("produces reasonable levels for typical activity counts", () => {
    // 最低レベルは1
    expect(calculateBuildingLevel(0)).toBe(1);

    // 少しの活動でも意味のある（ただし低めの）レベルになる
    const levelSmall = calculateBuildingLevel(5);
    expect(levelSmall).toBeGreaterThanOrEqual(2);
    expect(levelSmall).toBeLessThanOrEqual(5);

    // 中程度の活動
    const levelMedium = calculateBuildingLevel(100);
    expect(levelMedium).toBeGreaterThanOrEqual(4);
    expect(levelMedium).toBeLessThanOrEqual(10);

    // 多めの活動（1000以上）でも極端に高くならない
    const levelHigh = calculateBuildingLevel(5000);
    expect(levelHigh).toBeGreaterThanOrEqual(8);
    expect(levelHigh).toBeLessThanOrEqual(15);
  });

  it("is monotonically increasing", () => {
    const counts = [0, 1, 5, 10, 50, 100, 500, 1000, 5000, 10000];
    for (let i = 1; i < counts.length; i++) {
      expect(calculateBuildingLevel(counts[i])).toBeGreaterThanOrEqual(
        calculateBuildingLevel(counts[i - 1])
      );
    }
  });
});

// ============================================================
// calculateBuildingLevels
// ============================================================

describe("calculateBuildingLevels", () => {
  it("maps activity types to correct buildings", () => {
    const summary: ActivitySummary = {
      totalCommits: 100,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalIssues: 20,
      totalReviews: 40,
    };

    const levels = calculateBuildingLevels(summary);

    // 鍛冶屋 = コミット数
    expect(levels.smithy).toBe(calculateBuildingLevel(100));
    // 家 = PR 作成数
    expect(levels.house).toBe(calculateBuildingLevel(50));
    // 城 = PR マージ数
    expect(levels.castle).toBe(calculateBuildingLevel(30));
    // 農場 = Issue 数
    expect(levels.farm).toBe(calculateBuildingLevel(20));
    // 図書館 = レビュー数
    expect(levels.library).toBe(calculateBuildingLevel(40));
  });

  it("returns all level 1 for zero activity", () => {
    const summary: ActivitySummary = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalIssues: 0,
      totalReviews: 0,
    };

    const levels = calculateBuildingLevels(summary);

    expect(levels.smithy).toBe(1);
    expect(levels.house).toBe(1);
    expect(levels.castle).toBe(1);
    expect(levels.farm).toBe(1);
    expect(levels.library).toBe(1);
  });

  it("returns different levels for different activity counts", () => {
    const summary: ActivitySummary = {
      totalCommits: 1000,
      totalPRsCreated: 10,
      totalPRsMerged: 0,
      totalIssues: 5,
      totalReviews: 500,
    };

    const levels = calculateBuildingLevels(summary);

    // 鍛冶屋は家より高いはず（コミット1000 > PR10）
    expect(levels.smithy).toBeGreaterThan(levels.house);
    // 図書館は農場より高いはず（レビュー500 > Issue5）
    expect(levels.library).toBeGreaterThan(levels.farm);
    // 城は最低のはず（マージ済みPRが0）
    expect(levels.castle).toBe(1);
  });
});

// ============================================================
// calculateVillageLevel
// ============================================================

describe("calculateVillageLevel", () => {
  it("returns minimum village level for all level-1 buildings", () => {
    const levels: BuildingLevels = {
      smithy: 1,
      house: 1,
      castle: 1,
      farm: 1,
      library: 1,
    };

    // 全建物Lv1: floor(5 / 5) + 1 = 2
    expect(calculateVillageLevel(levels)).toBe(2);
  });

  it("scales with the average building level", () => {
    const levels: BuildingLevels = {
      smithy: 5,
      house: 5,
      castle: 5,
      farm: 5,
      library: 5,
    };

    // floor(25 / 5) + 1 = 6
    expect(calculateVillageLevel(levels)).toBe(6);
  });

  it("handles uneven building levels", () => {
    const levels: BuildingLevels = {
      smithy: 10,
      house: 2,
      castle: 1,
      farm: 3,
      library: 4,
    };

    // floor(20 / 5) + 1 = 5
    expect(calculateVillageLevel(levels)).toBe(5);
  });

  it("increases as buildings level up", () => {
    const lowLevels: BuildingLevels = {
      smithy: 1,
      house: 1,
      castle: 1,
      farm: 1,
      library: 1,
    };

    const highLevels: BuildingLevels = {
      smithy: 10,
      house: 10,
      castle: 10,
      farm: 10,
      library: 10,
    };

    expect(calculateVillageLevel(highLevels)).toBeGreaterThan(
      calculateVillageLevel(lowLevels)
    );
  });
});

// ============================================================
// calculatePopulation
// ============================================================

describe("calculatePopulation", () => {
  it("returns base population for 0 PRs", () => {
    expect(calculatePopulation(0)).toBe(5);
  });

  it("returns base population for negative PRs", () => {
    expect(calculatePopulation(-5)).toBe(5);
  });

  it("increases with PR count", () => {
    const pop10 = calculatePopulation(10);
    const pop50 = calculatePopulation(50);

    expect(pop50).toBeGreaterThan(pop10);
  });

  it("calculates correct population for known values", () => {
    // PR 0件: 5 + 0 * 2 = 5
    expect(calculatePopulation(0)).toBe(5);
    // PR 10件: 5 + 10 * 2 = 25
    expect(calculatePopulation(10)).toBe(25);
    // PR 100件: 5 + 100 * 2 = 205
    expect(calculatePopulation(100)).toBe(205);
  });

  it("has more population when more PRs are created", () => {
    // 仕様「PR 作成数 = 家の建物。PR が多いほど人口が増える」を検証する
    expect(calculatePopulation(100)).toBeGreaterThan(calculatePopulation(10));
    expect(calculatePopulation(10)).toBeGreaterThan(calculatePopulation(0));
  });
});

// ============================================================
// generateVillageName
// ============================================================

describe("generateVillageName", () => {
  it("generates name in the format 'username王国'", () => {
    expect(generateVillageName("octocat")).toBe("octocat\u738B\u56FD");
  });

  it("works with various usernames", () => {
    expect(generateVillageName("john")).toBe("john\u738B\u56FD");
    expect(generateVillageName("dev-user")).toBe("dev-user\u738B\u56FD");
    expect(generateVillageName("a")).toBe("a\u738B\u56FD");
  });
});

// ============================================================
// generateVillageData
// ============================================================

describe("generateVillageData", () => {
  it("generates complete village data from activity summary and username", () => {
    const summary: ActivitySummary = {
      totalCommits: 100,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalIssues: 20,
      totalReviews: 40,
    };

    const data = generateVillageData("testuser", summary);

    expect(data.name).toBe("testuser\u738B\u56FD");
    expect(data.level).toBeGreaterThanOrEqual(1);
    expect(data.population).toBeGreaterThanOrEqual(5);
    expect(data.smithyLevel).toBeGreaterThanOrEqual(1);
    expect(data.houseLevel).toBeGreaterThanOrEqual(1);
    expect(data.castleLevel).toBeGreaterThanOrEqual(1);
    expect(data.farmLevel).toBeGreaterThanOrEqual(1);
    expect(data.libraryLevel).toBeGreaterThanOrEqual(1);
  });

  it("returns consistent results for the same input", () => {
    const summary: ActivitySummary = {
      totalCommits: 500,
      totalPRsCreated: 100,
      totalPRsMerged: 80,
      totalIssues: 50,
      totalReviews: 200,
    };

    const data1 = generateVillageData("user1", summary);
    const data2 = generateVillageData("user1", summary);

    expect(data1).toEqual(data2);
  });

  it("is a pure function - no side effects", () => {
    const summary: ActivitySummary = {
      totalCommits: 100,
      totalPRsCreated: 50,
      totalPRsMerged: 30,
      totalIssues: 20,
      totalReviews: 40,
    };

    // 例外を投げず、DB にアクセスせず、入力も書き換えないはず
    const originalSummary = { ...summary };
    generateVillageData("testuser", summary);

    // 入力が変更されていないことを確認する
    expect(summary).toEqual(originalSummary);
  });

  it("returns level 1 buildings and minimum population for zero activity", () => {
    const summary: ActivitySummary = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalIssues: 0,
      totalReviews: 0,
    };

    const data = generateVillageData("newuser", summary);

    expect(data.smithyLevel).toBe(1);
    expect(data.houseLevel).toBe(1);
    expect(data.castleLevel).toBe(1);
    expect(data.farmLevel).toBe(1);
    expect(data.libraryLevel).toBe(1);
    expect(data.population).toBe(5);
  });
});
