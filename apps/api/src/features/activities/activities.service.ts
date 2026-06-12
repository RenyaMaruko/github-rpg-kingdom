import { fetchAllGitHubData } from "../../infrastructure/github/github.fetcher";
import {
  batchUpsertActivities,
  hasUserActivities,
  getActivitySummary,
  getActivitiesByRepository,
  getContributionCalendar,
  getStreakDays,
  getRecentActivities,
} from "./activities.repository";
import type { SyncStatus, ActivitySummary } from "@github-rpg/shared";

/**
 * In-memory map of user sync status (userId -> SyncStatus).
 * This tracks whether a sync is in progress, completed, or has errored.
 * In production, this should be persisted or use Redis.
 */
const syncStatusMap = new Map<string, SyncStatus>();

/**
 * Check if the user already has synced activity data.
 */
export async function checkHasData(userId: string): Promise<boolean> {
  return hasUserActivities(userId);
}

/**
 * Get the current sync status for a user.
 * Returns 'idle' if no sync has been initiated.
 */
export function getSyncStatus(userId: string): SyncStatus {
  return syncStatusMap.get(userId) || { status: "idle" };
}

/**
 * Callback type for post-sync processing.
 * The route layer passes this to avoid cross-feature imports.
 *
 * Receives userId, username, and the activity summary so that
 * downstream features (character, village) can be generated/updated.
 */
export type OnSyncComplete = (
  userId: string,
  username: string,
  summary: ActivitySummary
) => Promise<void>;

/**
 * Trigger the initial sync of GitHub data for a user.
 * This is an async operation - it sets the status to 'syncing' immediately,
 * then processes in the background.
 *
 * If the user already has data, or if a sync is already in progress, this is a no-op.
 *
 * accessToken and username are passed from the route layer to avoid
 * cross-feature imports (Architecture rule: features must not import from each other).
 *
 * onSyncComplete is an optional callback that runs after sync completes successfully.
 * The route layer uses this to trigger character generation without cross-feature imports.
 */
export async function triggerInitialSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<SyncStatus> {
  // Check if already syncing
  const currentStatus = syncStatusMap.get(userId);
  if (currentStatus?.status === "syncing") {
    return currentStatus;
  }

  // Check if user already has data
  const hasData = await hasUserActivities(userId);
  if (hasData) {
    const summary = await getActivitySummary(userId);

    // Run post-sync callback even for already-synced users
    // to ensure character and village are generated
    if (onSyncComplete) {
      try {
        await onSyncComplete(userId, username, summary);
      } catch (err) {
        console.error("Post-sync callback error (existing data):", err);
      }
    }

    const completedStatus: SyncStatus = {
      status: "completed",
      message: "Data already synced",
      summary,
    };
    syncStatusMap.set(userId, completedStatus);
    return completedStatus;
  }

  // Set syncing status
  const syncingStatus: SyncStatus = {
    status: "syncing",
    message: "GitHub data is being fetched...",
  };
  syncStatusMap.set(userId, syncingStatus);

  // Start background sync
  performSync(userId, accessToken, username, onSyncComplete).catch((error) => {
    console.error(`Sync failed for user ${userId}:`, error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Check for token-related errors
    const isTokenError =
      errorMessage.includes("401") ||
      errorMessage.includes("Bad credentials") ||
      errorMessage.includes("Unauthorized") ||
      errorMessage.includes("token");

    syncStatusMap.set(userId, {
      status: "error",
      message: isTokenError
        ? "GitHub API token is invalid or has been revoked. Please re-login."
        : `Sync failed: ${errorMessage}`,
    });
  });

  return syncingStatus;
}

/**
 * Perform the actual sync operation.
 * Fetches data from GitHub API and saves to DB.
 *
 * accessToken and username are received from the caller (route layer)
 * instead of fetching from auth.repository to maintain feature isolation.
 */
async function performSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<void> {
  if (!accessToken) {
    throw new Error("No access token found for user");
  }

  // Fetch all GitHub data
  const githubData = await fetchAllGitHubData(accessToken, username);

  // Save activities to DB
  const activitiesForDB = githubData.activities.map((a) => ({
    userId,
    activityDate: a.activityDate,
    repositoryName: a.repositoryName,
    isOwnRepo: a.isOwnRepo,
    actionType: a.actionType,
    count: a.count,
  }));

  await batchUpsertActivities(activitiesForDB);

  // Get summary from DB (to ensure consistency)
  const summary = await getActivitySummary(userId);

  // Run post-sync callback (e.g., character and village generation)
  if (onSyncComplete) {
    try {
      await onSyncComplete(userId, username, summary);
    } catch (err) {
      console.error("Post-sync callback error:", err);
      // Don't fail the sync itself if callback fails
    }
  }

  // Update sync status to completed
  syncStatusMap.set(userId, {
    status: "completed",
    message: "Sync completed successfully",
    summary,
  });
}

/**
 * Trigger a refresh sync for a user who already has data.
 * This re-fetches GitHub data and updates the DB.
 * Used by the dashboard "update" button and background sync.
 */
export async function triggerRefreshSync(
  userId: string,
  accessToken: string,
  username: string,
  onSyncComplete?: OnSyncComplete
): Promise<SyncStatus> {
  // Check if already syncing
  const currentStatus = syncStatusMap.get(userId);
  if (currentStatus?.status === "syncing") {
    return currentStatus;
  }

  // Set syncing status
  const syncingStatus: SyncStatus = {
    status: "syncing",
    message: "Refreshing GitHub data...",
  };
  syncStatusMap.set(userId, syncingStatus);

  // Start background refresh
  performSync(userId, accessToken, username, onSyncComplete).catch((error) => {
    console.error(`Refresh failed for user ${userId}:`, error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    syncStatusMap.set(userId, {
      status: "error",
      message: `Refresh failed: ${errorMessage}`,
    });
  });

  return syncingStatus;
}

/**
 * Get the activity summary for a user from DB.
 */
export async function getUserActivitySummary(
  userId: string
): Promise<ActivitySummary> {
  return getActivitySummary(userId);
}

/**
 * Get repository-level activity breakdown for a user.
 */
export async function getUserRepositoryActivities(userId: string) {
  return getActivitiesByRepository(userId);
}

/**
 * Get contribution calendar data for the contribution graph.
 */
export async function getUserContributionCalendar(userId: string) {
  return getContributionCalendar(userId);
}

/**
 * Get the user's current contribution streak.
 */
export async function getUserStreak(userId: string) {
  return getStreakDays(userId);
}

/**
 * Get recent activities for the user.
 */
export async function getUserRecentActivities(
  userId: string,
  limit: number = 5
) {
  return getRecentActivities(userId, limit);
}
