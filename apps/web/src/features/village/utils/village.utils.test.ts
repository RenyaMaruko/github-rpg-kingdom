import { describe, it, expect } from "vitest";
import { BUILDING_LEVEL_SCALE } from "@github-rpg/shared";
import {
  levelToImageNumber,
  buildingImagePath,
  minCountForLevel,
  activitiesUntilNextLevel,
} from "./village.utils";

// 建物レベル式（テストの期待値検証用に再掲）
const levelFromCount = (count: number) =>
  Math.floor(BUILDING_LEVEL_SCALE * Math.log(count + 1)) + 1;

describe("levelToImageNumber", () => {
  it("1未満は01にクランプする", () => {
    expect(levelToImageNumber(0)).toBe("01");
    expect(levelToImageNumber(-3)).toBe("01");
    expect(levelToImageNumber(1)).toBe("01");
  });

  it("中間のレベルはゼロ埋め2桁になる", () => {
    expect(levelToImageNumber(2)).toBe("02");
    expect(levelToImageNumber(8)).toBe("08");
    expect(levelToImageNumber(3)).toBe("03");
  });

  it("10以上は10にクランプする", () => {
    expect(levelToImageNumber(10)).toBe("10");
    expect(levelToImageNumber(11)).toBe("10");
    expect(levelToImageNumber(99)).toBe("10");
  });

  it("小数は切り捨ててからクランプする", () => {
    expect(levelToImageNumber(8.9)).toBe("08");
  });
});

describe("buildingImagePath", () => {
  it("プレフィックスとレベルからパスを組み立てる", () => {
    expect(buildingImagePath("blacksmith", 8)).toBe(
      "/images/village/blacksmith_08.png",
    );
    expect(buildingImagePath("research", 3)).toBe(
      "/images/village/research_03.png",
    );
    expect(buildingImagePath("castle", 1)).toBe(
      "/images/village/castle_01.png",
    );
    expect(buildingImagePath("library", 15)).toBe(
      "/images/village/library_10.png",
    );
  });
});

describe("minCountForLevel", () => {
  it("レベル1以下は活動0で到達できる", () => {
    expect(minCountForLevel(1)).toBe(0);
    expect(minCountForLevel(0)).toBe(0);
  });

  it("各レベルの最小カウントが建物レベル式と整合する", () => {
    // レベル 2〜9 について、最小カウントで本当にそのレベル以上になり、
    // その1つ手前ではレベルに満たないことを確認する
    for (let level = 2; level <= 9; level++) {
      const min = minCountForLevel(level);
      expect(levelFromCount(min)).toBeGreaterThanOrEqual(level);
      expect(levelFromCount(min - 1)).toBeLessThan(level);
    }
  });

  it("既知の値と一致する", () => {
    expect(minCountForLevel(2)).toBe(2);
    expect(minCountForLevel(3)).toBe(5);
  });
});

describe("activitiesUntilNextLevel", () => {
  it("次レベルに必要な残り回数を返す", () => {
    // レベル1（カウント0）から次レベル2に必要なのは最小2なので、残り2回
    expect(activitiesUntilNextLevel(0, 1)).toBe(2);
    // カウント1・レベル1 → 残り1回でレベル2
    expect(activitiesUntilNextLevel(1, 1)).toBe(1);
  });

  it("レベル2からレベル3への残り回数を返す", () => {
    // レベル3の最小は5。現在カウント2なら残り3回
    expect(activitiesUntilNextLevel(2, 2)).toBe(3);
  });

  it("既に必要数を超えている場合は0を返し負にしない", () => {
    // カウントが十分多ければ残りは0
    expect(activitiesUntilNextLevel(100, 1)).toBe(0);
  });

  it("計算結果で次レベルに実際に到達する", () => {
    const count = 2;
    const level = levelFromCount(count); // 現在レベル
    const remaining = activitiesUntilNextLevel(count, level);
    // 現在カウント + 残り回数で次レベル以上になる
    expect(levelFromCount(count + remaining)).toBeGreaterThanOrEqual(level + 1);
  });
});
