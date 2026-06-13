import { pgTable, uuid, varchar, integer, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

// ユーザーイベントテーブル。GitHub Events API（/users/{username}/events）から取得した
// 直近の個別イベント（プッシュ・PR・Issue・レビュー・作成）を1件ずつ保持する。
// 集計済みの user_activities とは別に、「最近の活動」をそのまま並べて見せるために使う。
export const userEvents = pgTable("user_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // GitHub のイベント ID。重複登録を防ぐため一意制約を張る（冪等な UPSERT の基準）
  githubEventId: varchar("github_event_id", { length: 64 }).notNull().unique(),
  actionType: varchar("action_type", { length: 50 }).notNull(), // 種別: 'push' / 'pr_created' / 'pr_merged' / 'issue_opened' / 'issue_closed' / 'review' / 'create'
  repositoryName: varchar("repository_name", { length: 512 }).notNull(),
  title: text("title").notNull(), // 画面に表示する説明文
  exp: integer("exp").notNull().default(0), // このイベントで獲得する EXP（種別ごとの固定値）
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(), // GitHub 上でイベントが発生した日時
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
