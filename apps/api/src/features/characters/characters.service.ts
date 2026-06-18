/**
 * キャラクター Service 層
 *
 * キャラクターの生成と取得を取りまとめる。
 * Model（純粋関数）と Repository（DB アクセス）の橋渡しを担う。
 */

import type { ActivityInput, Character } from "@github-rpg/shared";
import { generateCharacterData } from "./characters.model";
import {
  findCharacterByUserId,
  upsertCharacter,
  getOssContributionCount,
} from "./characters.repository";

/**
 * ユーザーのキャラクターを取得する。
 * まだキャラクターが存在しなければ null を返す。
 * DB 行のスネークケースをドメイン型（キャメルケース）に変換して返す。
 */
export async function getCharacter(
  userId: string
): Promise<Character | null> {
  const row = await findCharacterByUserId(userId);
  if (!row) {
    return null;
  }

  // DB 行をレスポンス用のキャラクター型に変換
  return {
    id: row.id,
    userId: row.user_id,
    level: row.level,
    job: row.job as Character["job"],
    totalExp: row.total_exp,
    hp: row.hp,
    attack: row.attack,
    intelligence: row.intelligence,
    dexterity: row.dexterity,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

/**
 * 活動サマリーからキャラクターを生成または更新する。
 *
 * データ同期の完了後に呼ばれる。
 * feature 間の import を避けるため、activitySummary は呼び出し元から渡される
 * （OSS 件数は Repository から取得する）。
 *
 * 処理の流れ:
 * 1. サマリー + OSS データから ActivityInput を組み立てる
 * 2. Model 層（純粋関数）を呼んでキャラクターデータを計算する
 * 3. Repository 層を通して DB に保存する（連続日数 streak も合わせて保存）
 *
 * streak（連続コントリビューション日数）は activities feature が算出した値を
 * コンポジションルート（app.ts）から渡してもらう。
 * 全ユーザーのランキングで毎回計算すると重いため、ここで characters に保存しておく。
 */
export async function generateOrUpdateCharacter(
  userId: string,
  activitySummary: {
    totalCommits: number;
    totalPRsCreated: number;
    totalPRsMerged: number;
    totalReviews: number;
    totalIssues: number;
  },
  streak = 0
): Promise<Character> {
  // OSS コントリビューション件数を Repository から取得
  const ossContributions = await getOssContributionCount(userId);

  // Model 計算用の入力データを組み立てる
  const input: ActivityInput = {
    ...activitySummary,
    ossContributions,
  };

  // 純粋な Model 関数でキャラクターデータを計算
  const characterData = generateCharacterData(input);

  // DB に保存（算出済みの streak も合わせて永続化する）
  const row = await upsertCharacter({
    userId,
    ...characterData,
    streak,
  });

  // DB 行をレスポンス用のキャラクター型に変換
  return {
    id: row.id,
    userId: row.user_id,
    level: row.level,
    job: row.job as Character["job"],
    totalExp: row.total_exp,
    hp: row.hp,
    attack: row.attack,
    intelligence: row.intelligence,
    dexterity: row.dexterity,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
