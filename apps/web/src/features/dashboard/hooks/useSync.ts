import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SyncStatus } from "@github-rpg/shared";
import {
  triggerSync,
  fetchSyncStatus,
  fetchHasData,
} from "../api/activities.api";

const POLL_INTERVAL = 2000; // Poll every 2 seconds while syncing

/**
 * Hook to manage the initial sync flow.
 * 1. On mount, checks if user has data
 * 2. If no data, triggers sync
 * 3. While syncing, polls for status
 * 4. When complete, returns summary data
 */
export function useSync() {
  const queryClient = useQueryClient();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ status: "idle" });
  const hasTriggered = useRef(false);

  // Check if user has existing data
  const hasDataQuery = useQuery({
    queryKey: ["activities", "has-data"],
    queryFn: fetchHasData,
    retry: 1,
  });

  // Mutation to trigger sync
  const syncMutation = useMutation({
    mutationFn: triggerSync,
    onSuccess: (data) => {
      setSyncStatus(data);
    },
    onError: (error) => {
      setSyncStatus({
        status: "error",
        message: error instanceof Error ? error.message : "Failed to trigger sync",
      });
    },
  });

  // Poll sync status while syncing
  const statusQuery = useQuery({
    queryKey: ["activities", "sync-status"],
    queryFn: fetchSyncStatus,
    enabled: syncStatus.status === "syncing",
    refetchInterval: POLL_INTERVAL,
    retry: 1,
  });

  // When hasData result comes back, trigger sync if needed
  useEffect(() => {
    if (
      hasDataQuery.data &&
      !hasDataQuery.data.hasData &&
      !hasTriggered.current &&
      !syncMutation.isPending
    ) {
      hasTriggered.current = true;
      syncMutation.mutate();
    }
  }, [hasDataQuery.data, syncMutation]);

  // Update sync status from polling
  useEffect(() => {
    if (statusQuery.data) {
      setSyncStatus(statusQuery.data);
      if (
        statusQuery.data.status === "completed" ||
        statusQuery.data.status === "error"
      ) {
        // Stop polling and invalidate related queries
        queryClient.invalidateQueries({ queryKey: ["activities"] });
      }
    }
  }, [statusQuery.data, queryClient]);

  // If user already has data, mark as completed
  useEffect(() => {
    if (hasDataQuery.data?.hasData) {
      setSyncStatus({ status: "completed", message: "Data already synced" });
    }
  }, [hasDataQuery.data]);

  const retry = useCallback(() => {
    hasTriggered.current = false;
    setSyncStatus({ status: "idle" });
    queryClient.invalidateQueries({ queryKey: ["activities", "has-data"] });
  }, [queryClient]);

  return {
    syncStatus,
    isLoading: hasDataQuery.isLoading,
    isSyncing: syncStatus.status === "syncing",
    isCompleted: syncStatus.status === "completed",
    isError: syncStatus.status === "error",
    errorMessage: syncStatus.status === "error" ? syncStatus.message : null,
    retry,
  };
}
