import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { db, sql } from "@github-rpg/db";

// Import directly to test
import {
  upsertActivity,
  batchUpsertActivities,
  hasUserActivities,
  getActivitySummary,
} from "./activities.repository";

/**
 * Integration tests for activities.repository.ts
 * These tests run against the real database to verify UPSERT idempotency
 * and query correctness.
 *
 * Requires: PostgreSQL running at DATABASE_URL
 */

// Test user ID (we'll create a test user for FK constraint)
const TEST_USER_ID = "00000000-0000-0000-0000-000000000099";
const TEST_GITHUB_ID = 999999;

describe("activities.repository (integration)", () => {
  beforeAll(async () => {
    // Create a test user to satisfy foreign key constraints
    await db.execute(sql`
      INSERT INTO users (id, github_id, username, avatar_url, access_token)
      VALUES (${TEST_USER_ID}, ${TEST_GITHUB_ID}, 'test-repo-user', 'https://example.com/avatar.png', 'encrypted-token')
      ON CONFLICT (github_id) DO UPDATE SET
        username = EXCLUDED.username
    `);
  });

  afterAll(async () => {
    // Clean up test data
    await db.execute(sql`
      DELETE FROM user_activities WHERE user_id = ${TEST_USER_ID}
    `);
    await db.execute(sql`
      DELETE FROM users WHERE id = ${TEST_USER_ID}
    `);
  });

  beforeEach(async () => {
    // Clean activities before each test
    await db.execute(sql`
      DELETE FROM user_activities WHERE user_id = ${TEST_USER_ID}
    `);
  });

  describe("upsertActivity", () => {
    it("should insert a new activity record", async () => {
      await upsertActivity({
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "test/repo",
        isOwnRepo: true,
        actionType: "commit",
        count: 10,
      });

      const result = await db.execute(sql`
        SELECT * FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
          AND activity_date = '2024-06-01'
          AND repository_name = 'test/repo'
          AND action_type = 'commit'
      `);

      expect(result.length).toBe(1);
      const row = result[0] as unknown as {
        count: number;
        is_own_repo: boolean;
      };
      expect(row.count).toBe(10);
      expect(row.is_own_repo).toBe(true);
    });

    it("should be idempotent - upsert same data twice yields one row", async () => {
      const params = {
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "test/repo",
        isOwnRepo: true,
        actionType: "commit",
        count: 10,
      };

      // Insert twice
      await upsertActivity(params);
      await upsertActivity(params);

      const result = await db.execute(sql`
        SELECT * FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
          AND activity_date = '2024-06-01'
          AND repository_name = 'test/repo'
          AND action_type = 'commit'
      `);

      // Should still be only 1 row
      expect(result.length).toBe(1);
    });

    it("should update count on conflict", async () => {
      await upsertActivity({
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "test/repo",
        isOwnRepo: true,
        actionType: "commit",
        count: 10,
      });

      // Upsert with different count
      await upsertActivity({
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "test/repo",
        isOwnRepo: true,
        actionType: "commit",
        count: 25,
      });

      const result = await db.execute(sql`
        SELECT count FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
          AND activity_date = '2024-06-01'
          AND repository_name = 'test/repo'
          AND action_type = 'commit'
      `);

      expect(result.length).toBe(1);
      const row = result[0] as unknown as { count: number };
      expect(row.count).toBe(25);
    });

    it("should store is_own_repo as boolean", async () => {
      await upsertActivity({
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "oss/project",
        isOwnRepo: false,
        actionType: "commit",
        count: 3,
      });

      const result = await db.execute(sql`
        SELECT is_own_repo FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
          AND repository_name = 'oss/project'
      `);

      const row = result[0] as unknown as { is_own_repo: boolean };
      expect(row.is_own_repo).toBe(false);
      expect(typeof row.is_own_repo).toBe("boolean");
    });
  });

  describe("batchUpsertActivities", () => {
    it("should insert multiple activities atomically", async () => {
      const activities = [
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "commit",
          count: 5,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-b",
          isOwnRepo: false,
          actionType: "pr_created",
          count: 2,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-02",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "review",
          count: 1,
        },
      ];

      await batchUpsertActivities(activities);

      const result = await db.execute(sql`
        SELECT COUNT(*) AS cnt FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
      `);

      const row = result[0] as unknown as { cnt: string };
      expect(Number(row.cnt)).toBe(3);
    });

    it("should handle empty array gracefully", async () => {
      await expect(batchUpsertActivities([])).resolves.toBeUndefined();
    });

    it("should be idempotent when called with same data", async () => {
      const activities = [
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/idempotent",
          isOwnRepo: true,
          actionType: "commit",
          count: 10,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/idempotent",
          isOwnRepo: true,
          actionType: "pr_created",
          count: 3,
        },
      ];

      // Call batch upsert twice with the same data
      await batchUpsertActivities(activities);
      await batchUpsertActivities(activities);

      const result = await db.execute(sql`
        SELECT COUNT(*) AS cnt FROM user_activities
        WHERE user_id = ${TEST_USER_ID}
          AND repository_name = 'test/idempotent'
      `);

      const row = result[0] as unknown as { cnt: string };
      // Should still be 2 rows, not 4
      expect(Number(row.cnt)).toBe(2);
    });
  });

  describe("hasUserActivities", () => {
    it("should return false when user has no activities", async () => {
      const result = await hasUserActivities(TEST_USER_ID);
      expect(result).toBe(false);
    });

    it("should return true when user has activities", async () => {
      await upsertActivity({
        userId: TEST_USER_ID,
        activityDate: "2024-06-01",
        repositoryName: "test/repo",
        isOwnRepo: true,
        actionType: "commit",
        count: 1,
      });

      const result = await hasUserActivities(TEST_USER_ID);
      expect(result).toBe(true);
    });
  });

  describe("getActivitySummary", () => {
    it("should return zero totals for user with no activities", async () => {
      const summary = await getActivitySummary(TEST_USER_ID);
      expect(summary).toEqual({
        totalCommits: 0,
        totalPRsCreated: 0,
        totalPRsMerged: 0,
        totalReviews: 0,
        totalIssues: 0,
      });
    });

    it("should sum activities correctly by type", async () => {
      const activities = [
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "commit",
          count: 10,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-02",
          repositoryName: "test/repo-b",
          isOwnRepo: false,
          actionType: "commit",
          count: 5,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "pr_created",
          count: 3,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "pr_merged",
          count: 2,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "review",
          count: 7,
        },
        {
          userId: TEST_USER_ID,
          activityDate: "2024-06-01",
          repositoryName: "test/repo-a",
          isOwnRepo: true,
          actionType: "issue",
          count: 4,
        },
      ];

      await batchUpsertActivities(activities);

      const summary = await getActivitySummary(TEST_USER_ID);
      expect(summary).toEqual({
        totalCommits: 15,
        totalPRsCreated: 3,
        totalPRsMerged: 2,
        totalReviews: 7,
        totalIssues: 4,
      });
    });
  });
});
