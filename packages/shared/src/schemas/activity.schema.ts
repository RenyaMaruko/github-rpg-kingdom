import { z } from "zod";

export const ActionTypeSchema = z.enum([
  "commit",
  "pr_created",
  "pr_merged",
  "review",
  "issue",
]);

export type ActionType = z.infer<typeof ActionTypeSchema>;

export const UserActivitySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  activityDate: z.string(),
  repositoryName: z.string(),
  isOwnRepo: z.boolean(),
  actionType: ActionTypeSchema,
  count: z.number(),
});

export type UserActivity = z.infer<typeof UserActivitySchema>;

export const ActivitySummarySchema = z.object({
  totalCommits: z.number(),
  totalPRsCreated: z.number(),
  totalPRsMerged: z.number(),
  totalReviews: z.number(),
  totalIssues: z.number(),
});

export type ActivitySummary = z.infer<typeof ActivitySummarySchema>;

export const SyncStatusSchema = z.object({
  status: z.enum(["idle", "syncing", "completed", "error"]),
  message: z.string().optional(),
  summary: ActivitySummarySchema.optional(),
});

export type SyncStatus = z.infer<typeof SyncStatusSchema>;
