import { client } from "../../../lib/api-client";
import type { SyncStatus, ActivitySummary } from "@github-rpg/shared";

/**
 * GitHub の活動データの初回同期を開始する。
 */
export async function triggerSync(): Promise<SyncStatus> {
  const res = await client.activities.sync.$post();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * 現在の同期ステータスを確認する。
 */
export async function fetchSyncStatus(): Promise<SyncStatus> {
  const res = await client.activities.sync.status.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * ユーザーが同期済みの活動データを持っているか確認する。
 */
export async function fetchHasData(): Promise<{ hasData: boolean }> {
  const res = await client.activities["has-data"].$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as { hasData: boolean };
}

/**
 * GitHub の活動データを再取得（再同期）する。
 */
export async function triggerRefresh(): Promise<SyncStatus> {
  const res = await client.activities.refresh.$post();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * ユーザーの活動サマリーを取得する。
 */
export async function fetchActivitySummary(): Promise<ActivitySummary> {
  const res = await client.activities.summary.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as ActivitySummary;
}

/**
 * ユーザーの活動をリポジトリ単位で取得する。
 */
export async function fetchRepositoryActivities(): Promise<
  Array<{
    repositoryName: string;
    isOwnRepo: boolean;
    totalCount: number;
    actionTypes: string[];
  }>
> {
  const res = await client.activities.repositories.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as Array<{
    repositoryName: string;
    isOwnRepo: boolean;
    totalCount: number;
    actionTypes: string[];
  }>;
}

/**
 * 貢献カレンダーの1日分のエントリ。
 */
export interface ContributionDay {
  date: string;
  count: number;
}

/**
 * ユーザーの貢献カレンダーデータと連続記録（streak）を取得する。
 */
export async function fetchContributions(): Promise<{
  calendar: ContributionDay[];
  streak: number;
}> {
  const res = await client.activities.contributions.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as {
    calendar: ContributionDay[];
    streak: number;
  };
}

/**
 * API から返ってくる最近の活動1件分のエントリ。
 */
export interface RecentActivity {
  activity_date: string;
  repository_name: string;
  action_type: string;
  count: number;
}

/**
 * ユーザーの最近の活動を取得する。
 */
export async function fetchRecentActivities(): Promise<{
  activities: RecentActivity[];
}> {
  const res = await client.activities.recent.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as { activities: RecentActivity[] };
}
