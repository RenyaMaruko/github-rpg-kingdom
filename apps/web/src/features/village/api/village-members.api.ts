import { client } from "../../../lib/api-client";
import type { VillageMember } from "@github-rpg/shared";

/**
 * 現在のユーザーの村の住人一覧（collaborator）を取得する。
 * 自分自身を先頭に並べた住人配列を返す。
 */
export async function fetchVillageMembers(): Promise<VillageMember[]> {
  const res = await client.villages.members.$get();

  // 異常系はエラーとして投げる（呼び出し元の useQuery でハンドリング）
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  const data = (await res.json()) as { members: VillageMember[] };
  return data.members;
}
