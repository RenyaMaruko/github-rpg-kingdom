import { client } from "../../../lib/api-client";
import type { Village } from "@github-rpg/shared";

/**
 * 現在のユーザーの村データを取得する。
 * まだ村が生成されていない場合（404）は null を返す。
 */
export async function fetchVillage(): Promise<Village | null> {
  const res = await client.villages.me.$get();

  // 404 は村が未生成であることを意味する
  if (res.status === 404) {
    return null;
  }

  // それ以外の異常系はエラーとして投げる
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return (await res.json()) as Village;
}
