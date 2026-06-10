import { db, sql } from "@github-rpg/db";
import { decrypt } from "../infrastructure/auth/encryption";
import { fetchAllGitHubData } from "../infrastructure/github/github.fetcher";
import { batchUpsertActivities, getActivitySummary } from "../features/activities/activities.repository";
import type { ActivitySummary } from "@github-rpg/shared";

/**
 * Background sync interval in milliseconds.
 * Default: 30 minutes.
 */
const SYNC_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Minimum time since last sync before allowing another sync.
 * Prevents excessive API calls.
 * Default: 15 minutes.
 */
const MIN_SYNC_GAP_MINUTES = 15;

/**
 * Callback type for post-sync processing (character/village update).
 */
type OnSyncComplete = (
  userId: string,
  username: string,
  summary: ActivitySummary
) => Promise<void>;

let syncTimer: ReturnType<typeof setInterval> | null = null;
let onSyncCompleteCallback: OnSyncComplete | undefined;

/**
 * Get all users who are eligible for background sync.
 * Returns users who have an access token and whose last activity update
 * was more than MIN_SYNC_GAP_MINUTES ago.
 */
async function getEligibleUsers(): Promise<
  Array<{
    id: string;
    username: string;
    access_token: string;
  }>
> {
  const result = await db.execute(sql`
    SELECT u.id, u.username, u.access_token
    FROM users u
    WHERE u.access_token IS NOT NULL
    AND (
      u.updated_at < NOW() - INTERVAL '${sql.raw(String(MIN_SYNC_GAP_MINUTES))} minutes'
      OR NOT EXISTS (
        SELECT 1 FROM user_activities ua WHERE ua.user_id = u.id
      )
    )
    LIMIT 10
  `);

  return (result as unknown as Array<{
    id: string;
    username: string;
    access_token: string;
  }>).filter((row) => row.access_token);
}

/**
 * Sync a single user's GitHub data.
 */
async function syncUser(
  userId: string,
  username: string,
  encryptedToken: string
): Promise<void> {
  try {
    const accessToken = decrypt(encryptedToken);
    if (!accessToken) {
      console.warn(`[BGSync] No valid token for user ${username}`);
      return;
    }

    console.log(`[BGSync] Syncing data for user ${username}...`);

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

    // Update user's updated_at timestamp
    await db.execute(sql`
      UPDATE users SET updated_at = NOW() WHERE id = ${userId}
    `);

    // Get summary and run post-sync callback
    if (onSyncCompleteCallback) {
      const summary = await getActivitySummary(userId);
      await onSyncCompleteCallback(userId, username, summary);
    }

    console.log(`[BGSync] Completed sync for user ${username}`);
  } catch (error) {
    console.error(
      `[BGSync] Failed to sync user ${username}:`,
      error instanceof Error ? error.message : error
    );
  }
}

/**
 * Run a single background sync cycle.
 * Processes eligible users sequentially to avoid rate limit issues.
 */
async function runSyncCycle(): Promise<void> {
  console.log("[BGSync] Starting background sync cycle...");

  try {
    const users = await getEligibleUsers();

    if (users.length === 0) {
      console.log("[BGSync] No users eligible for sync");
      return;
    }

    console.log(`[BGSync] Found ${users.length} users to sync`);

    for (const user of users) {
      await syncUser(user.id, user.username, user.access_token);
    }

    console.log("[BGSync] Background sync cycle completed");
  } catch (error) {
    console.error(
      "[BGSync] Sync cycle error:",
      error instanceof Error ? error.message : error
    );
  }
}

/**
 * Start the background sync timer.
 * This runs periodically to keep user data up to date,
 * catching any activity that might have been missed.
 */
export function startBackgroundSync(callback?: OnSyncComplete): void {
  if (syncTimer) {
    console.log("[BGSync] Background sync already running");
    return;
  }

  onSyncCompleteCallback = callback;

  console.log(
    `[BGSync] Starting background sync (interval: ${SYNC_INTERVAL_MS / 1000}s)`
  );

  // Run first cycle after a short delay (give server time to start)
  setTimeout(() => {
    runSyncCycle();
  }, 10_000);

  // Then run periodically
  syncTimer = setInterval(() => {
    runSyncCycle();
  }, SYNC_INTERVAL_MS);
}

/**
 * Stop the background sync timer.
 */
export function stopBackgroundSync(): void {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
    console.log("[BGSync] Background sync stopped");
  }
}
