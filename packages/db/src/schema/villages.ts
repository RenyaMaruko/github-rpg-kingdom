import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

// 村テーブル。ユーザーの GitHub 活動から算出した村レベル・人口・
// 各建物（鍛冶屋/研究所/城/農場/図書館）のレベルを保持する（ユーザー1人につき1村）
export const villages = pgTable("villages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  name: varchar("name", { length: 255 }).notNull(),
  level: integer("level").notNull().default(1),
  population: integer("population").notNull().default(1),
  smithyLevel: integer("smithy_level").notNull().default(1),
  researchLevel: integer("research_level").notNull().default(1),
  castleLevel: integer("castle_level").notNull().default(1),
  farmLevel: integer("farm_level").notNull().default(1),
  libraryLevel: integer("library_level").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
