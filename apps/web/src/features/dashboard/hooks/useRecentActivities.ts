import { useQuery } from "@tanstack/react-query";
import { fetchRecentActivities } from "../api/activities.api";

/**
 * Hook to fetch the user's recent activities.
 * Only enabled when sync is completed.
 */
export function useRecentActivities(enabled: boolean) {
  return useQuery({
    queryKey: ["activities", "recent"],
    queryFn: fetchRecentActivities,
    enabled,
    retry: 1,
  });
}
