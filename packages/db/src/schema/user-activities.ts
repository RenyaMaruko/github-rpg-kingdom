import { pgTable, uuid, varchar, integer, boolean, date, timestamp, unique } from "drizzle-orm/pg-core";
import { users } from "./users";

// ユーザー活動テーブル。GitHub から取得した日次の活動を
// 「日付 × リポジトリ × アクション種別」単位で集計して保持する
export const userActivities = pgTable(
  "user_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityDate: date("activity_date").notNull(),
    repositoryName: varchar("repository_name", { length: 512 }).notNull(),
    isOwnRepo: boolean("is_own_repo").notNull().default(false),
    actionType: varchar("action_type", { length: 50 }).notNull(), // アクション種別: 'commit' / 'pr_created' / 'pr_merged' / 'review' / 'issue'
    count: integer("count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // 同じユーザー・日付・リポジトリ・アクション種別の重複登録を防ぐ一意制約
    uniqueActivity: unique("unique_user_activity").on(
      table.userId,
      table.activityDate,
      table.repositoryName,
      table.actionType
    ),
  })
);
