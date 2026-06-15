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
 * 貢献グラフ取得APIのレスポンス。
 * calendar は全年分の日次データ、years は選択可能な年（新しい年が先頭）、
 * streak は現在の連続記録日数。フロントは years で年を選び calendar をフィルタする。
 */
export interface ContributionsResponse {
  calendar: ContributionDay[];
  streak: number;
  years: number[];
}

/**
 * ユーザーの貢献カレンダーデータ（全年分）・選択可能な年・連続記録（streak）を取得する。
 */
export async function fetchContributions(): Promise<ContributionsResponse> {
  const res = await client.activities.contributions.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as ContributionsResponse;
}

/**
 * 最近の活動1件分。GitHub Events API 由来のイベントを表す。
 * action_type はイベント種別（push / pr_created / pr_merged / issue_opened /
 * issue_closed / review / create）、title は表示用の説明文、
 * exp は獲得EXP（CreateEvent などは 0）、occurred_at はイベント発生日時（ISO 文字列）。
 */
export interface RecentActivity {
  action_type: string;
  repository_name: string;
  title: string;
  exp: number;
  occurred_at: string;
}

/**
 * ユーザーの最近の活動一覧を取得する。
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
