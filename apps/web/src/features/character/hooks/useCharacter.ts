import { useQuery } from "@tanstack/react-query";
import { fetchCharacter } from "../api/character.api";

/**
 * Hook to fetch the current user's character.
 * Only enabled when sync is completed.
 */
export function useCharacter(enabled: boolean) {
  return useQuery({
    queryKey: ["character", "me"],
    queryFn: fetchCharacter,
    enabled,
    retry: 2,
    // Refetch on window focus to pick up character updates
    refetchOnWindowFocus: true,
  });
}
