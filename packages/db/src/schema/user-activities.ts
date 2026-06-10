import { pgTable, uuid, varchar, integer, boolean, date, timestamp, unique } from "drizzle-orm/pg-core";
import { users } from "./users";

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
    actionType: varchar("action_type", { length: 50 }).notNull(), // 'commit', 'pr_created', 'pr_merged', 'review', 'issue'
    count: integer("count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    uniqueActivity: unique("unique_user_activity").on(
      table.userId,
      table.activityDate,
      table.repositoryName,
      table.actionType
    ),
  })
);
