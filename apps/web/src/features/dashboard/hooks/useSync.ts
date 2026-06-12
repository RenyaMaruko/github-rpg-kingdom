import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SyncStatus } from "@github-rpg/shared";
import {
  triggerSync,
  fetchSyncStatus,
  fetchHasData,
} from "../api/activities.api";

const POLL_INTERVAL = 2000; // 同期中は2秒ごとにステータスをポーリングする

/**
 * 初回同期の流れを管理するフック。
 * 1. マウント時にユーザーのデータが既にあるか確認する
 * 2. データが無ければ同期を開始する
 * 3. 同期中はステータスをポーリングする
 * 4. 完了したらサマリーデータを返す
 */
export function useSync() {
  const queryClient = useQueryClient();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ status: "idle" });
  const hasTriggered = useRef(false);

  // ユーザーの既存データの有無を確認する
  const hasDataQuery = useQuery({
    queryKey: ["activities", "has-data"],
    queryFn: fetchHasData,
    retry: 1,
  });

  // 同期を開始するミューテーション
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

  // 同期中だけステータスをポーリングするクエリ
  const statusQuery = useQuery({
    queryKey: ["activities", "sync-status"],
    queryFn: fetchSyncStatus,
    enabled: syncStatus.status === "syncing",
    refetchInterval: POLL_INTERVAL,
    retry: 1,
  });

  // hasData の結果が返ってきたら、必要に応じて同期を開始する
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

  // ポーリング結果で同期ステータスを更新する
  useEffect(() => {
    if (statusQuery.data) {
      setSyncStatus(statusQuery.data);
      if (
        statusQuery.data.status === "completed" ||
        statusQuery.data.status === "error"
      ) {
        // ポーリングを止めて関連クエリを無効化する
        queryClient.invalidateQueries({ queryKey: ["activities"] });
      }
    }
  }, [statusQuery.data, queryClient]);

  // 既にデータがある場合は完了扱いにする
  useEffect(() => {
    if (hasDataQuery.data?.hasData) {
      setSyncStatus({ status: "completed", message: "Data already synced" });
    }
  }, [hasDataQuery.data]);

  // エラー時などに同期フローを最初からやり直す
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
