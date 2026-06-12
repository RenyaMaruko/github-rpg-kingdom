import { useQuery } from "@tanstack/react-query";
import { fetchContributions } from "../api/activities.api";

/**
 * Hook to fetch the user's contribution calendar and streak.
 * Only enabled when sync is completed.
 */
export function useContributions(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "contributions"],
    queryFn: fetchContributions,
    enabled,
    retry: 1,
  });
}
