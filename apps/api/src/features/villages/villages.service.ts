/**
 * 村 Service 層
 *
 * 村の生成と取得を取りまとめる。
 * Model（純粋関数）と Repository（DB アクセス）の橋渡しを担う。
 */

import type { Village, ActivitySummary } from "@github-rpg/shared";
import { generateVillageData } from "./villages.model";
import { findVillageByUserId, upsertVillage } from "./villages.repository";

/**
 * ユーザーの村を取得する。
 * まだ村が存在しなければ null を返す。
 * DB 行のスネークケースをドメイン型（キャメルケース）に変換して返す。
 */
export async function getVillage(userId: string): Promise<Village | null> {
  const row = await findVillageByUserId(userId);
  if (!row) {
    return null;
  }

  // DB 行をレスポンス用の村型に変換
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    level: row.level,
    population: row.population,
    smithyLevel: row.smithy_level,
    houseLevel: row.house_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}

/**
 * 活動サマリーから村を生成または更新する。
 *
 * データ同期の完了後に呼ばれる。
 * feature 間の import を避けるため、activitySummary と username は呼び出し元から渡される。
 *
 * 処理の流れ:
 * 1. Model 層（純粋関数）を呼んで村データを計算する
 * 2. Repository 層を通して DB に保存する
 */
export async function generateOrUpdateVillage(
  userId: string,
  username: string,
  activitySummary: ActivitySummary
): Promise<Village> {
  // 純粋な Model 関数で村データを計算
  const villageData = generateVillageData(username, activitySummary);

  // DB に保存
  const row = await upsertVillage({
    userId,
    ...villageData,
  });

  // DB 行をレスポンス用の村型に変換
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    level: row.level,
    population: row.population,
    smithyLevel: row.smithy_level,
    houseLevel: row.house_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}
