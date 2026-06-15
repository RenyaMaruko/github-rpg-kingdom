/**
 * 村 Model 層 - 純粋関数群
 *
 * 村の計算に関わるゲームルールはすべてここに定義する。
 * これらの関数は純粋関数（DB アクセスや副作用なし）で、
 * 入力データを受け取って計算結果を返すだけ。
 */

import type { ActivitySummary } from "@github-rpg/shared";
import type { BuildingLevels, VillageMember } from "@github-rpg/shared";
import {
  BUILDING_LEVEL_SCALE,
  VILLAGE_LEVEL_DIVISOR,
  POPULATION_MINIMUM,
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
 * - 研究所（research）: PR 作成数
 * - 城（castle）: PR マージ数
 * - 農場（farm）: Issue 解決数
 * - 図書館（library）: レビュー数
 */
export function calculateBuildingLevels(
  summary: ActivitySummary
): BuildingLevels {
  return {
    smithy: calculateBuildingLevel(summary.totalCommits),
    research: calculateBuildingLevel(summary.totalPRsCreated),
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
    buildingLevels.research +
    buildingLevels.castle +
    buildingLevels.farm +
    buildingLevels.library;

  return Math.floor(totalBuildingLevels / VILLAGE_LEVEL_DIVISOR) + 1;
}

// ============================================================
// 人口の正規化
// ============================================================

/**
 * 村の人口（協働メンバーのユニーク数）を表示・保存用に正規化する。
 *
 * 人口は GitHub API（collaborators 取得）由来の値であり、ここでは計算しない。
 * この関数は「不正な値（負数・小数・取得失敗時の 0 など）を安全な整数に丸める」だけの
 * 純粋関数。自分自身は必ず村にいるため、最低でも POPULATION_MINIMUM（1人）を保証する。
 */
export function normalizePopulation(population: number): number {
  // 不正な値（NaN や負数）や 0 は最低人口にフォールバックする
  if (!Number.isFinite(population) || population < POPULATION_MINIMUM) {
    return POPULATION_MINIMUM;
  }
  // 小数で来た場合に備えて整数に丸める
  return Math.floor(population);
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
// 村の住人（collaborator）の整形
// ============================================================

// 住人の生データ（DB 由来）の最小形。login と avatarUrl を持つ。
export interface RawVillageMember {
  login: string;
  avatarUrl: string;
}

/**
 * 住人リストに「自分自身か」フラグを付け、自分を先頭に並べ替える純粋関数。
 *
 * - login の大文字小文字を無視して selfLogin と比較し isSelf を決める
 * - 自分自身は必ず先頭に置く（一覧で「あなた」を目立たせるため）
 * - 自分以外は入力順（呼び出し元で login 昇順ソート済み想定）を保つ安定ソート
 *
 * DB アクセスや副作用は持たない。
 */
export function markAndSortVillageMembers(
  rawMembers: RawVillageMember[],
  selfLogin: string
): VillageMember[] {
  const normalizedSelf = selfLogin.toLowerCase();

  // 各住人に isSelf を付与する
  const marked: VillageMember[] = rawMembers.map((m) => ({
    login: m.login,
    avatarUrl: m.avatarUrl,
    isSelf: m.login.toLowerCase() === normalizedSelf,
  }));

  // 自分を先頭に。それ以外は元の順序を維持する（安定ソート）
  return marked
    .map((member, index) => ({ member, index }))
    .sort((a, b) => {
      if (a.member.isSelf && !b.member.isSelf) return -1;
      if (!a.member.isSelf && b.member.isSelf) return 1;
      return a.index - b.index;
    })
    .map(({ member }) => member);
}

// ============================================================
// 村データ全体の生成
// ============================================================

/**
 * 活動サマリー・ユーザー名・協働メンバー数から村の完全なデータを生成する。
 * 純粋関数（副作用・DB アクセスなし）で、村名・レベル・人口・各建物レベルをまとめて返す。
 *
 * 建物レベル・村レベルは活動量ベースで算出する（従来通り）。
 * 人口だけは GitHub API 由来の「協働メンバーのユニーク数」を受け取り、正規化して使う。
 */
export function generateVillageData(
  username: string,
  summary: ActivitySummary,
  population: number
): {
  name: string;
  level: number;
  population: number;
  smithyLevel: number;
  researchLevel: number;
  castleLevel: number;
  farmLevel: number;
  libraryLevel: number;
} {
  const buildingLevels = calculateBuildingLevels(summary);
  const villageLevel = calculateVillageLevel(buildingLevels);
  // 人口は協働メンバー数（引数）を正規化して使う
  const normalizedPopulation = normalizePopulation(population);
  const name = generateVillageName(username);

  return {
    name,
    level: villageLevel,
    population: normalizedPopulation,
    smithyLevel: buildingLevels.smithy,
    researchLevel: buildingLevels.research,
    castleLevel: buildingLevels.castle,
    farmLevel: buildingLevels.farm,
    libraryLevel: buildingLevels.library,
  };
}
