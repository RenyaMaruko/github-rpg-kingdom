import { pgTable, uuid, varchar, text, timestamp, unique } from "drizzle-orm/pg-core";
import { users } from "./users";

// 村の住人テーブル。
// 住人 = 村の持ち主（ユーザー）が関わったリポジトリの collaborator（協働メンバー）。
// GitHub の collaborators 由来の login / avatar_url を保存し、住人一覧画面で表示する。
// (user_id, login) のユニーク制約で同期の冪等性を担保する（同じ住人は1行だけ）。
export const villageMembers = pgTable(
  "village_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    login: varchar("login", { length: 255 }).notNull(),
    avatarUrl: text("avatar_url").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    // 村の持ち主ごとに同じ login の住人は1行だけ（冪等 UPSERT 用）
    userLoginUnique: unique("village_members_user_login_unique").on(
      table.userId,
      table.login
    ),
  })
);
