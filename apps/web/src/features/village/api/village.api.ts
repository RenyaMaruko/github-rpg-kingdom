import { client } from "../../../lib/api-client";
import type { Village } from "@github-rpg/shared";

/**
 * Fetch the current user's village data.
 */
export async function fetchVillage(): Promise<Village | null> {
  const res = await client.villages.me.$get();

  // 404 means village not generated yet
  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return (await res.json()) as Village;
}
