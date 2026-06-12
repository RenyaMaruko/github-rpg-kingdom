import { client } from "../../../lib/api-client";
import type { SyncStatus, ActivitySummary } from "@github-rpg/shared";

/**
 * Trigger initial sync of GitHub activity data.
 */
export async function triggerSync(): Promise<SyncStatus> {
  const res = await client.activities.sync.$post();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * Check the current sync status.
 */
export async function fetchSyncStatus(): Promise<SyncStatus> {
  const res = await client.activities.sync.status.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * Check if the user has any synced activity data.
 */
export async function fetchHasData(): Promise<{ hasData: boolean }> {
  const res = await client.activities["has-data"].$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as { hasData: boolean };
}

/**
 * Trigger a refresh of GitHub activity data (re-sync).
 */
export async function triggerRefresh(): Promise<SyncStatus> {
  const res = await client.activities.refresh.$post();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as SyncStatus;
}

/**
 * Get the user's activity summary.
 */
export async function fetchActivitySummary(): Promise<ActivitySummary> {
  const res = await client.activities.summary.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return (await res.json()) as ActivitySummary;
}

/**
 * Get the user's activities by repository.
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
 * Contribution calendar entry.
 */
export interface ContributionDay {
  date: string;
  count: number;
}

/**
 * Get the user's contribution calendar data and streak.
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
 * Recent activity entry from the API.
 */
export interface RecentActivity {
  activity_date: string;
  repository_name: string;
  action_type: string;
  count: number;
}

/**
 * Get the user's recent activities.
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
