import { client } from "../../../lib/api-client";
import type { ActivitySummary } from "@github-rpg/shared";

/**
 * 村画面が必要とする活動サマリーを取得する。
 *
 * 各建物のレベルの元になっている活動数（コミット数・PR数など）を表示するために使う。
 * フィーチャー間の直接 import を避けるため、村フィーチャー自身が
 * 共有の api-client を通じて GET /activities/summary を呼ぶ。
 */
export async function fetchActivitySummary(): Promise<ActivitySummary> {
  const res = await client.activities.summary.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as ActivitySummary;
}
