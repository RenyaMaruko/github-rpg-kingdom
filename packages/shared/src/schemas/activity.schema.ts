import { z } from "zod";

// GitHub 活動のアクション種別。コミット / PR作成 / PRマージ / レビュー / Issue の5種類
export const ActionTypeSchema = z.enum([
  "commit",
  "pr_created",
  "pr_merged",
  "review",
  "issue",
]);

export type ActionType = z.infer<typeof ActionTypeSchema>;

// 1件のユーザー活動を表すスキーマ。
// 「日付 × リポジトリ × アクション種別」ごとに件数を集計した単位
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

// 活動サマリーのスキーマ。アクション種別ごとの累計件数をまとめたもので、
// ダッシュボードの表示やキャラクター・村のステータス算出に使う
export const ActivitySummarySchema = z.object({
  totalCommits: z.number(),
  totalPRsCreated: z.number(),
  totalPRsMerged: z.number(),
  totalReviews: z.number(),
  totalIssues: z.number(),
});

export type ActivitySummary = z.infer<typeof ActivitySummarySchema>;

// GitHub データ同期の進捗状態を表すスキーマ。
// 待機中 / 同期中 / 完了 / エラー の状態に加え、メッセージや完了時のサマリーを持つ
export const SyncStatusSchema = z.object({
  status: z.enum(["idle", "syncing", "completed", "error"]),
  message: z.string().optional(),
  summary: ActivitySummarySchema.optional(),
});

export type SyncStatus = z.infer<typeof SyncStatusSchema>;
