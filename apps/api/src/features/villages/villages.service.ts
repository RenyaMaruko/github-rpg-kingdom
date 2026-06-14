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
    researchLevel: row.research_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}

/**
 * 活動サマリーと協働メンバー数から村を生成または更新する。
 *
 * データ同期の完了後に呼ばれる。
 * feature 間の import を避けるため、activitySummary・username・population は呼び出し元から渡される。
 *
 * population（人口）は GitHub の collaborators 由来の協働メンバーのユニーク数。
 * 取得に失敗した場合（呼び出し元から undefined が来た場合）は、
 * 前回保存していた人口を維持し、それも無ければ最低 1 人にフォールバックする（安全側に倒す）。
 *
 * 処理の流れ:
 * 1. 人口を確定する（取得失敗時は前回値 or 最低1人にフォールバック）
 * 2. Model 層（純粋関数）を呼んで村データを計算する
 * 3. Repository 層を通して DB に保存する
 */
export async function generateOrUpdateVillage(
  userId: string,
  username: string,
  activitySummary: ActivitySummary,
  population?: number
): Promise<Village> {
  // 人口を確定する。取得失敗（undefined）なら前回値を引き継ぎ、無ければ最低1人にする
  let effectivePopulation = population;
  if (effectivePopulation === undefined) {
    const existing = await findVillageByUserId(userId);
    effectivePopulation = existing?.population ?? 1;
  }

  // 純粋な Model 関数で村データを計算（人口は協働メンバー数を使う）
  const villageData = generateVillageData(
    username,
    activitySummary,
    effectivePopulation
  );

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
    researchLevel: row.research_level,
    castleLevel: row.castle_level,
    farmLevel: row.farm_level,
    libraryLevel: row.library_level,
  };
}
