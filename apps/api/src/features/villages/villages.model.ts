/**
 * 村 Model 層 - 純粋関数群
 *
 * 村の計算に関わるゲームルールはすべてここに定義する。
 * これらの関数は純粋関数（DB アクセスや副作用なし）で、
 * 入力データを受け取って計算結果を返すだけ。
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
// 建物レベル計算
// ============================================================

/**
 * 活動件数から建物1棟のレベルを計算する。
 *
 * 対数カーブを使う:
 *   level = floor(A * ln(count + 1)) + 1
 *
 * これにより以下を満たす:
 * - 活動0 -> レベル1（ln(1)=0 なので最低値）
 * - 少しの活動でも意味のあるレベルになる（例: 10 -> Lv 3-4）
 * - 非常に多い活動でもレベルが極端に大きくならない
 * - 逓減カーブ（対数的な伸び）になる
 *
 * A = 1.2 のときの例:
 * - count=0   -> floor(1.2 * ln(1))  + 1 = floor(0)    + 1 = 1
 * - count=5   -> floor(1.2 * ln(6))  + 1 = floor(2.15) + 1 = 3
 * - count=10  -> floor(1.2 * ln(11)) + 1 = floor(2.88) + 1 = 3
 * - count=50  -> floor(1.2 * ln(51)) + 1 = floor(4.72) + 1 = 5
 * - count=200 -> floor(1.2 * ln(201))+ 1 = floor(6.36) + 1 = 7
 * - count=1000-> floor(1.2 * ln(1001))+ 1= floor(8.29) + 1 = 9
 * - count=5000-> floor(1.2 * ln(5001))+ 1= floor(10.22)+ 1 = 11
 */
export function calculateBuildingLevel(count: number): number {
  // 負の値は最低レベルの1に丸める
  if (count < 0) {
    return 1;
  }
  return Math.floor(BUILDING_LEVEL_SCALE * Math.log(count + 1)) + 1;
}

/**
 * 活動サマリーから全建物のレベルを計算する。
 *
 * 対応関係:
 * - 鍛冶屋（smithy）: コミット数
 * - 家（house）: PR 作成数
 * - 城（castle）: PR マージ数
 * - 農場（farm）: Issue 解決数
 * - 図書館（library）: レビュー数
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
// 村レベル計算
// ============================================================

/**
 * 各建物のレベルから村全体のレベルを計算する。
 *
 * 村レベル = floor(全建物レベルの合計 / VILLAGE_LEVEL_DIVISOR) + 1
 *
 * 村の平均的な発展度合いを表す。
 * 全建物がレベル5の村なら:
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
// 人口計算
// ============================================================

/**
 * 村の人口を計算する。
 *
 * 人口は PR 作成数（家の建物）に基づく。
 * PR 作成 = 家を建てる = 住民が増える、という見立て。
 *
 * 計算式: population = POPULATION_BASE + totalPRsCreated * POPULATION_PER_PR
 *
 * これにより以下を満たす:
 * - PR が0でも最低 POPULATION_BASE の人口がいる
 * - PR が多いほど人口が増える（単純化のため線形に増加）
 */
export function calculatePopulation(totalPRsCreated: number): number {
  // 負の値なら基礎人口を返す
  if (totalPRsCreated < 0) {
    return POPULATION_BASE;
  }
  return POPULATION_BASE + totalPRsCreated * POPULATION_PER_PR;
}

// ============================================================
// 村名生成
// ============================================================

/**
 * ユーザー名から村の名前を生成する。
 *
 * フォーマット: 「username王国」
 */
export function generateVillageName(username: string): string {
  return `${username}\u738B\u56FD`; // username王国
}

// ============================================================
// 村データ全体の生成
// ============================================================

/**
 * 活動サマリーとユーザー名から村の完全なデータを生成する。
 * 純粋関数（副作用・DB アクセスなし）で、村名・レベル・人口・各建物レベルをまとめて返す。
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
