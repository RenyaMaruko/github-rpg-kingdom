import { client } from "../../../lib/api-client";
import type { Character } from "@github-rpg/shared";

/**
 * Fetch the current user's character data.
 */
export async function fetchCharacter(): Promise<Character | null> {
  const res = await client.characters.me.$get();

  // 404 means character not generated yet
  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  return (await res.json()) as Character;
}
