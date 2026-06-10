import { useQuery } from "@tanstack/react-query";
import { fetchActivitySummary } from "../api/activities.api";

/**
 * Hook to fetch the user's activity summary.
 * Only enabled when sync is completed.
 */
export function useActivitySummary(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "summary"],
    queryFn: fetchActivitySummary,
    enabled,
    retry: 1,
  });
}
