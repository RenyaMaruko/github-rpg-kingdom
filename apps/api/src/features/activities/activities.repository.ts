import { db, sql } from "@github-rpg/db";

interface UpsertActivityParams {
  userId: string;
  activityDate: string;
  repositoryName: string;
  isOwnRepo: boolean;
  actionType: string;
  count: number;
}

/**
 * Upsert a single activity record.
 * If a record with the same (user_id, activity_date, repository_name, action_type) exists,
 * it updates the count. This ensures idempotency.
 */
export async function upsertActivity(
  params: UpsertActivityParams
): Promise<void> {
  await db.execute(sql`
    INSERT INTO user_activities (user_id, activity_date, repository_name, is_own_repo, action_type, count)
    VALUES (${params.userId}, ${params.activityDate}, ${params.repositoryName}, ${params.isOwnRepo}, ${params.actionType}, ${params.count})
    ON CONFLICT (user_id, activity_date, repository_name, action_type) DO UPDATE SET
      count = EXCLUDED.count,
      is_own_repo = EXCLUDED.is_own_repo,
      updated_at = NOW()
  `);
}

/**
 * Batch upsert multiple activity records within a single Drizzle transaction.
 * This is significantly more performant than individual inserts,
 * and ensures atomicity -- either all records are inserted or none.
 */
export async function batchUpsertActivities(
  activities: UpsertActivityParams[]
): Promise<void> {
  if (activities.length === 0) {
    return;
  }

  // Use Drizzle ORM's transaction API for atomicity and performance
  await db.transaction(async (tx) => {
    for (const activity of activities) {
      await tx.execute(sql`
        INSERT INTO user_activities (user_id, activity_date, repository_name, is_own_repo, action_type, count)
        VALUES (${activity.userId}, ${activity.activityDate}, ${activity.repositoryName}, ${activity.isOwnRepo}, ${activity.actionType}, ${activity.count})
        ON CONFLICT (user_id, activity_date, repository_name, action_type) DO UPDATE SET
          count = EXCLUDED.count,
          is_own_repo = EXCLUDED.is_own_repo,
          updated_at = NOW()
      `);
    }
  });
}

/**
 * Check if a user has any activity data already synced.
 * Used to determine if initial sync is needed.
 */
export async function hasUserActivities(userId: string): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT EXISTS(
      SELECT 1 FROM user_activities WHERE user_id = ${userId} LIMIT 1
    ) AS has_data
  `);

  const row = result[0] as unknown as { has_data: boolean };
  return row.has_data === true;
}

/**
 * Get activity summary totals for a user.
 */
export async function getActivitySummary(userId: string): Promise<{
  totalCommits: number;
  totalPRsCreated: number;
  totalPRsMerged: number;
  totalReviews: number;
  totalIssues: number;
}> {
  const result = await db.execute(sql`
    SELECT
      COALESCE(SUM(CASE WHEN action_type = 'commit' THEN count ELSE 0 END), 0) AS total_commits,
      COALESCE(SUM(CASE WHEN action_type = 'pr_created' THEN count ELSE 0 END), 0) AS total_prs_created,
      COALESCE(SUM(CASE WHEN action_type = 'pr_merged' THEN count ELSE 0 END), 0) AS total_prs_merged,
      COALESCE(SUM(CASE WHEN action_type = 'review' THEN count ELSE 0 END), 0) AS total_reviews,
      COALESCE(SUM(CASE WHEN action_type = 'issue' THEN count ELSE 0 END), 0) AS total_issues
    FROM user_activities
    WHERE user_id = ${userId}
  `);

  const row = result[0] as unknown as {
    total_commits: string;
    total_prs_created: string;
    total_prs_merged: string;
    total_reviews: string;
    total_issues: string;
  };

  return {
    totalCommits: Number(row.total_commits),
    totalPRsCreated: Number(row.total_prs_created),
    totalPRsMerged: Number(row.total_prs_merged),
    totalReviews: Number(row.total_reviews),
    totalIssues: Number(row.total_issues),
  };
}

/**
 * Get all activities for a user, optionally filtered by action type.
 */
export async function getUserActivities(
  userId: string,
  actionType?: string
): Promise<
  Array<{
    id: string;
    user_id: string;
    activity_date: string;
    repository_name: string;
    is_own_repo: boolean;
    action_type: string;
    count: number;
    created_at: Date;
    updated_at: Date;
  }>
> {
  if (actionType) {
    const result = await db.execute(sql`
      SELECT id, user_id, activity_date, repository_name, is_own_repo, action_type, count, created_at, updated_at
      FROM user_activities
      WHERE user_id = ${userId} AND action_type = ${actionType}
      ORDER BY activity_date DESC
    `);
    return result as unknown as Array<{
      id: string;
      user_id: string;
      activity_date: string;
      repository_name: string;
      is_own_repo: boolean;
      action_type: string;
      count: number;
      created_at: Date;
      updated_at: Date;
    }>;
  }

  const result = await db.execute(sql`
    SELECT id, user_id, activity_date, repository_name, is_own_repo, action_type, count, created_at, updated_at
    FROM user_activities
    WHERE user_id = ${userId}
    ORDER BY activity_date DESC
  `);
  return result as unknown as Array<{
    id: string;
    user_id: string;
    activity_date: string;
    repository_name: string;
    is_own_repo: boolean;
    action_type: string;
    count: number;
    created_at: Date;
    updated_at: Date;
  }>;
}

/**
 * Get activities grouped by repository for a user (for OSS判定).
 */
export async function getActivitiesByRepository(
  userId: string
): Promise<
  Array<{
    repository_name: string;
    is_own_repo: boolean;
    total_count: number;
    action_types: string;
  }>
> {
  const result = await db.execute(sql`
    SELECT
      repository_name,
      is_own_repo,
      SUM(count) AS total_count,
      STRING_AGG(DISTINCT action_type, ',') AS action_types
    FROM user_activities
    WHERE user_id = ${userId}
    GROUP BY repository_name, is_own_repo
    ORDER BY total_count DESC
  `);

  return result as unknown as Array<{
    repository_name: string;
    is_own_repo: boolean;
    total_count: number;
    action_types: string;
  }>;
}
