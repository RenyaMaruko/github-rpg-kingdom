import { Hono } from "hono";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getUserAccessToken } from "../../infrastructure/auth/user-credentials";
import {
  triggerInitialSync,
  triggerRefreshSync,
  getSyncStatus,
  checkHasData,
  getUserActivitySummary,
  getUserRepositoryActivities,
  getUserContributionCalendar,
  getUserStreak,
  getUserRecentActivities,
} from "./activities.service";
import type { OnSyncComplete } from "./activities.service";

/**
 * Factory function to create the activities route.
 * Accepts an onSyncComplete callback injected from the composition root (app.ts)
 * to avoid cross-feature imports (Architecture rule: features must not import from each other).
 */
export function createActivitiesRoute(onSyncComplete?: OnSyncComplete) {
  return new Hono()
    /**
     * POST /activities/sync
     * Trigger initial sync of GitHub data.
     * Only runs if no data exists yet (idempotent).
     */
    .post("/sync", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        // Get access token from infrastructure layer (not from auth feature)
        const accessToken = await getUserAccessToken(user.sub);
        if (!accessToken) {
          return c.json(
            {
              status: "error" as const,
              message: "No access token found. Please re-login.",
            },
            401
          );
        }

        // Pass accessToken and username to service to avoid cross-feature imports.
        // The onSyncComplete callback generates/updates the character after sync.
        // This is injected from the composition root to maintain feature isolation.
        const status = await triggerInitialSync(
          user.sub,
          accessToken,
          user.username,
          onSyncComplete
        );
        return c.json(status);
      } catch (error) {
        console.error("Sync trigger error:", error);
        return c.json(
          {
            status: "error" as const,
            message: "Failed to trigger sync",
          },
          500
        );
      }
    })
    /**
     * GET /activities/sync/status
     * Check the current sync status.
     */
    .get("/sync/status", authMiddleware, (c) => {
      const user = c.get("user");
      const status = getSyncStatus(user.sub);
      return c.json(status);
    })
    /**
     * POST /activities/refresh
     * Trigger a refresh of GitHub data (re-sync for users who already have data).
     * This is used by the dashboard "update" button and the background sync job.
     */
    .post("/refresh", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const accessToken = await getUserAccessToken(user.sub);
        if (!accessToken) {
          return c.json(
            {
              status: "error" as const,
              message: "No access token found. Please re-login.",
            },
            401
          );
        }

        const status = await triggerRefreshSync(
          user.sub,
          accessToken,
          user.username,
          onSyncComplete
        );
        return c.json(status);
      } catch (error) {
        console.error("Refresh trigger error:", error);
        return c.json(
          {
            status: "error" as const,
            message: "Failed to trigger refresh",
          },
          500
        );
      }
    })
    /**
     * GET /activities/has-data
     * Check if the user has any synced activity data.
     */
    .get("/has-data", authMiddleware, async (c) => {
      const user = c.get("user");
      const hasData = await checkHasData(user.sub);
      return c.json({ hasData });
    })
    /**
     * GET /activities/summary
     * Get the user's activity summary totals.
     */
    .get("/summary", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const summary = await getUserActivitySummary(user.sub);
        return c.json(summary);
      } catch (error) {
        console.error("Summary fetch error:", error);
        return c.json({ error: "Failed to fetch activity summary" }, 500);
      }
    })
    /**
     * GET /activities/repositories
     * Get the user's activity data grouped by repository.
     */
    .get("/repositories", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const repos = await getUserRepositoryActivities(user.sub);
        return c.json(
          repos.map((r) => ({
            repositoryName: r.repository_name,
            isOwnRepo: r.is_own_repo,
            totalCount: Number(r.total_count),
            actionTypes: r.action_types.split(","),
          }))
        );
      } catch (error) {
        console.error("Repository activities fetch error:", error);
        return c.json(
          { error: "Failed to fetch repository activities" },
          500
        );
      }
    })
    /**
     * GET /activities/contributions
     * Get contribution calendar data for the contribution graph.
     */
    .get("/contributions", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const calendar = await getUserContributionCalendar(user.sub);
        const streak = await getUserStreak(user.sub);
        return c.json({ calendar, streak });
      } catch (error) {
        console.error("Contributions fetch error:", error);
        return c.json(
          { error: "Failed to fetch contribution data" },
          500
        );
      }
    })
    /**
     * GET /activities/recent
     * Get recent activities for the activity feed.
     */
    .get("/recent", authMiddleware, async (c) => {
      const user = c.get("user");

      try {
        const activities = await getUserRecentActivities(user.sub, 5);
        return c.json({ activities });
      } catch (error) {
        console.error("Recent activities fetch error:", error);
        return c.json(
          { error: "Failed to fetch recent activities" },
          500
        );
      }
    });
}
