import { pgTable, uuid, integer, varchar, text, timestamp } from "drizzle-orm/pg-core";

// ユーザーテーブル。GitHub OAuth で認証したユーザーの基本情報とアクセストークンを保持する
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  githubId: integer("github_id").notNull().unique(),
  username: varchar("username", { length: 255 }).notNull(),
  avatarUrl: text("avatar_url").notNull(),
  accessToken: text("access_token").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
