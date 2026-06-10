import { useQuery } from "@tanstack/react-query";
import { fetchVillage } from "../api/village.api";

/**
 * Hook to fetch the current user's village.
 * Only enabled when sync is completed.
 */
export function useVillage(enabled: boolean) {
  return useQuery({
    queryKey: ["village", "me"],
    queryFn: fetchVillage,
    enabled,
    retry: 2,
    refetchOnWindowFocus: true,
  });
}
