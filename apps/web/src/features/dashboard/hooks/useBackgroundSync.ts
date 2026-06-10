import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { triggerRefresh } from "../api/activities.api";

/**
 * Background data refresh interval (in milliseconds).
 * Default: 5 minutes.
 */
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Hook that periodically triggers a background refresh of GitHub data
 * when the dashboard is active. This ensures the dashboard stays up-to-date
 * without requiring manual page refreshes.
 *
 * The refresh:
 * 1. Calls POST /activities/refresh to re-fetch GitHub data
 * 2. Invalidates TanStack Query caches so components re-render with new data
 *
 * @param enabled - Whether background sync should be active
 */
export function useBackgroundSync(enabled: boolean) {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doRefresh = useCallback(async () => {
    try {
      await triggerRefresh();
      // Invalidate all relevant queries so they refetch
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["character"] });
      queryClient.invalidateQueries({ queryKey: ["village"] });
    } catch (error) {
      // Background refresh failures are non-critical; log and continue
      console.warn("[BGSync] Background refresh failed:", error);
    }
  }, [queryClient]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Start periodic refresh
    intervalRef.current = setInterval(doRefresh, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, doRefresh]);

  return { refresh: doRefresh };
}
