import { describe, it, expect } from "vitest";
import {
  calculateBuildingLevel,
  calculateBuildingLevels,
  calculateVillageLevel,
  normalizePopulation,
  generateVillageName,
  generateVillageData,
  markAndSortVillageMembers,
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
    // 研究所 = PR 作成数
    expect(levels.research).toBe(calculateBuildingLevel(50));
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
    expect(levels.research).toBe(1);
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

    // 鍛冶屋は研究所より高いはず（コミット1000 > PR10）
    expect(levels.smithy).toBeGreaterThan(levels.research);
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
      research: 1,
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
      research: 5,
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
      research: 2,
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
      research: 1,
      castle: 1,
      farm: 1,
      library: 1,
    };

    const highLevels: BuildingLevels = {
      smithy: 10,
      research: 10,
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
// normalizePopulation
// ============================================================

describe("normalizePopulation", () => {
  it("returns the collaborator count as-is for valid values", () => {
    // 人口は協働メンバーのユニーク数。正常な値はそのまま返す
    expect(normalizePopulation(1)).toBe(1);
    expect(normalizePopulation(5)).toBe(5);
    expect(normalizePopulation(42)).toBe(42);
  });

  it("falls back to the minimum (1) for 0", () => {
    // 自分自身は必ず村にいるため、0 でも最低1人にする
    expect(normalizePopulation(0)).toBe(1);
  });

  it("falls back to the minimum (1) for negative values", () => {
    expect(normalizePopulation(-5)).toBe(1);
  });

  it("falls back to the minimum (1) for NaN and non-finite values", () => {
    // NaN や Infinity などの非有限値は最低人口にフォールバックする
    expect(normalizePopulation(Number.NaN)).toBe(1);
    expect(normalizePopulation(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it("rounds down fractional values to an integer", () => {
    expect(normalizePopulation(3.9)).toBe(3);
    expect(normalizePopulation(1.2)).toBe(1);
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

    // \u4EBA\u53E3\u306F\u5354\u50CD\u30E1\u30F3\u30D0\u30FC\u306E\u30E6\u30CB\u30FC\u30AF\u6570\uFF08\u5F15\u6570\u3067\u6E21\u3059\uFF09
    const data = generateVillageData("testuser", summary, 5);

    expect(data.name).toBe("testuser\u738B\u56FD");
    expect(data.level).toBeGreaterThanOrEqual(1);
    expect(data.population).toBe(5);
    expect(data.smithyLevel).toBeGreaterThanOrEqual(1);
    expect(data.researchLevel).toBeGreaterThanOrEqual(1);
    expect(data.castleLevel).toBeGreaterThanOrEqual(1);
    expect(data.farmLevel).toBeGreaterThanOrEqual(1);
    expect(data.libraryLevel).toBeGreaterThanOrEqual(1);
  });

  it("uses the passed collaborator count as the population", () => {
    const summary: ActivitySummary = {
      totalCommits: 1000,
      totalPRsCreated: 200,
      totalPRsMerged: 150,
      totalIssues: 50,
      totalReviews: 80,
    };

    // \u4EBA\u53E3\u306F\u6D3B\u52D5\u91CF\u3067\u306F\u306A\u304F\u5354\u50CD\u30E1\u30F3\u30D0\u30FC\u6570\u3067\u6C7A\u307E\u308B\u3002PR \u304C\u591A\u304F\u3066\u3082\u4EBA\u53E3\u306F\u5F15\u6570\u306E\u5024\u306E\u307E\u307E
    expect(generateVillageData("u", summary, 3).population).toBe(3);
    expect(generateVillageData("u", summary, 12).population).toBe(12);
  });

  it("returns consistent results for the same input", () => {
    const summary: ActivitySummary = {
      totalCommits: 500,
      totalPRsCreated: 100,
      totalPRsMerged: 80,
      totalIssues: 50,
      totalReviews: 200,
    };

    const data1 = generateVillageData("user1", summary, 7);
    const data2 = generateVillageData("user1", summary, 7);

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
    generateVillageData("testuser", summary, 5);

    // 入力が変更されていないことを確認する
    expect(summary).toEqual(originalSummary);
  });

  it("returns level 1 buildings and minimum population (1) for zero activity and solo collaborator", () => {
    const summary: ActivitySummary = {
      totalCommits: 0,
      totalPRsCreated: 0,
      totalPRsMerged: 0,
      totalIssues: 0,
      totalReviews: 0,
    };

    // 協働メンバーが自分1人だけ（人口1）のケース
    const data = generateVillageData("newuser", summary, 1);

    expect(data.smithyLevel).toBe(1);
    expect(data.researchLevel).toBe(1);
    expect(data.castleLevel).toBe(1);
    expect(data.farmLevel).toBe(1);
    expect(data.libraryLevel).toBe(1);
    expect(data.population).toBe(1);
  });

  it("falls back to minimum population (1) when collaborator count is 0", () => {
    const summary: ActivitySummary = {
      totalCommits: 10,
      totalPRsCreated: 5,
      totalPRsMerged: 2,
      totalIssues: 1,
      totalReviews: 3,
    };

    // 取得失敗等で 0 が来ても、自分は必ず村にいるため最低1人になる
    const data = generateVillageData("newuser", summary, 0);
    expect(data.population).toBe(1);
  });
});

// ============================================================
// markAndSortVillageMembers
// ============================================================

describe("markAndSortVillageMembers", () => {
  it("marks the matching login as self (case-insensitive)", () => {
    const result = markAndSortVillageMembers(
      [
        { login: "Alice", avatarUrl: "a.png" },
        { login: "OctoCat", avatarUrl: "o.png" },
      ],
      "octocat"
    );

    const octocat = result.find((m) => m.login === "OctoCat");
    const alice = result.find((m) => m.login === "Alice");
    expect(octocat?.isSelf).toBe(true);
    expect(alice?.isSelf).toBe(false);
  });

  it("moves self to the front of the list", () => {
    const result = markAndSortVillageMembers(
      [
        { login: "alice", avatarUrl: "" },
        { login: "bob", avatarUrl: "" },
        { login: "me", avatarUrl: "" },
      ],
      "me"
    );

    expect(result[0].login).toBe("me");
    expect(result[0].isSelf).toBe(true);
  });

  it("keeps non-self members in their original order (stable sort)", () => {
    const result = markAndSortVillageMembers(
      [
        { login: "charlie", avatarUrl: "" },
        { login: "me", avatarUrl: "" },
        { login: "alice", avatarUrl: "" },
        { login: "bob", avatarUrl: "" },
      ],
      "me"
    );

    // 自分が先頭、それ以外は入力順を維持
    expect(result.map((m) => m.login)).toEqual([
      "me",
      "charlie",
      "alice",
      "bob",
    ]);
  });

  it("carries through login and avatarUrl unchanged", () => {
    const result = markAndSortVillageMembers(
      [{ login: "Alice", avatarUrl: "https://example.com/a.png" }],
      "me"
    );

    expect(result[0]).toEqual({
      login: "Alice",
      avatarUrl: "https://example.com/a.png",
      isSelf: false,
    });
  });

  it("returns an empty array for empty input", () => {
    expect(markAndSortVillageMembers([], "me")).toEqual([]);
  });

  it("handles a self-only list", () => {
    const result = markAndSortVillageMembers(
      [{ login: "me", avatarUrl: "x.png" }],
      "ME"
    );
    expect(result).toHaveLength(1);
    expect(result[0].isSelf).toBe(true);
  });
});
