import { client } from "../../../lib/api-client";
import type { Character } from "@github-rpg/shared";

/**
 * 現在のログインユーザーのキャラクターデータを取得する。
 * まだキャラクター未生成の場合は null を返す。
 */
export async function fetchCharacter(): Promise<Character | null> {
  const res = await client.characters.me.$get();

  // 404 はキャラクターが未生成という意味なので null を返す
  if (res.status === 404) {
    return null;
  }

  // それ以外のエラーは呼び出し側に投げる
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return (await res.json()) as Character;
}
