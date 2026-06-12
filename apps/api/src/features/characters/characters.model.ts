/**
 * キャラクター Model 層 - 純粋関数群
 *
 * キャラクター生成に関わるゲームルールはすべてここに定義する。
 * これらの関数は純粋関数（DB アクセスや副作用なし）で、
 * 入力データを受け取って計算結果を返すだけ。
 */

import type { ActivityInput, JobType, CharacterStats } from "@github-rpg/shared";
import { EXP_TABLE, LEVEL_CONSTANTS } from "@github-rpg/shared";

// ============================================================
// 経験値・レベル計算
// ============================================================

/**
 * 活動件数から合計経験値を計算する。
 *
 * EXP テーブル:
 * - コミット: +10
 * - PR 作成: +50
 * - PR マージ: +100
 * - Issue 解決: +30
 * - レビュー: +20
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
 * 合計経験値から対数カーブを使ってキャラクターのレベルを計算する。
 *
 * 調整の目標値:
 * - コミット100回（約1,000 EXP）-> Lv 15
 * - コミット1,000回（約10,000 EXP）-> Lv 35
 * - コミット5,000回（約50,000 EXP）-> Lv 55
 *
 * 計算式: level = round(A * ln(totalExp + B) + C)
 *
 * 定数は次の3点の連立方程式を解いて導出している:
 *   15 = A * ln(1000 + B) + C
 *   35 = A * ln(10000 + B) + C
 *   55 = A * ln(50000 + B) + C
 *
 * 解: B = 50_000_000 / 31_000 (約1612.9),
 *     A = 20 / (ln(10000+B) - ln(1000+B)) (約13.408),
 *     C = 15 - A * ln(1000+B) (約-90.496)
 */
export function calculateLevel(totalExp: number): number {
  // 経験値が0以下なら最低レベルの1
  if (totalExp <= 0) {
    return 1;
  }

  const rawLevel = Math.round(
    LEVEL_CONSTANTS.A * Math.log(totalExp + LEVEL_CONSTANTS.B) + LEVEL_CONSTANTS.C
  );
  return Math.max(1, rawLevel);
}

// ============================================================
// 職業判定
// ============================================================

/**
 * 活動の比率からキャラクターの職業を判定する。
 *
 * ルール:
 * - "warrior"    : コミットが支配的（全体の60%超）
 * - "sage"       : レビューが支配的（全体の30%超）
 * - "hero"       : OSS コントリビューションが大きい（全活動件数の25%超）
 * - "adventurer" : バランス型 / Issue 中心（デフォルト）
 *
 * 閾値は次の意図で設計している:
 * - 主にコミットするユーザーは "warrior"
 * - コードレビューを多くこなすユーザーは "sage"
 * - 他人のリポジトリへ貢献するユーザーは "hero"
 * - バランス型や Issue 中心のユーザーは "adventurer"
 */
export function determineJob(input: ActivityInput): JobType {
  const totalActivity =
    input.totalCommits +
    input.totalPRsCreated +
    input.totalPRsMerged +
    input.totalReviews +
    input.totalIssues;

  // 活動が無い場合はデフォルトで adventurer
  if (totalActivity === 0) {
    return "adventurer";
  }

  // 各種別の比率を算出
  const commitRatio = input.totalCommits / totalActivity;
  const reviewRatio = input.totalReviews / totalActivity;
  const ossRatio = input.ossContributions / totalActivity;

  // 優先順位: hero > sage > warrior > adventurer
  // hero: OSS コントリビューションが大きい
  if (ossRatio > 0.25) {
    return "hero";
  }

  // sage: レビューが支配的
  if (reviewRatio > 0.30) {
    return "sage";
  }

  // warrior: コミットが支配的
  if (commitRatio > 0.60) {
    return "warrior";
  }

  // デフォルト: adventurer（バランス型 / Issue 中心）
  return "adventurer";
}

// ============================================================
// ステータス計算
// ============================================================

/**
 * 活動データからキャラクターのステータスを計算する。
 *
 * - HP: 総活動量に基づく（エンゲージメントの広さ）
 * - 攻撃力: コミット数に基づく（コード出力量の直接指標）
 * - 知力: レビュー数に基づく（コードレビューの知恵）
 * - 器用さ: PR 数に基づく（プルリクエストを作る技量）
 *
 * 各ステータスは平方根カーブを使って逓減させ、
 * 非常に活発なユーザーでも値が極端に大きくならないようにしている。
 * 基礎値は10から始まる。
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
// キャラクター全体の生成
// ============================================================

/**
 * 活動入力からキャラクターの完全なデータを生成する。
 * 純粋関数（副作用なし）で、レベル・職業・経験値・各ステータスをまとめて返す。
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
