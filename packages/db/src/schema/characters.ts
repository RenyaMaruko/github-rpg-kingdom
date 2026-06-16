import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

// キャラクターテーブル。ユーザーの GitHub 活動から算出した
// レベル・職業・累計EXP・各ステータスを保持する（ユーザー1人につき1キャラ）
export const characters = pgTable("characters", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  level: integer("level").notNull().default(1),
  job: varchar("job", { length: 50 }).notNull().default("adventurer"),
  totalExp: integer("total_exp").notNull().default(0),
  hp: integer("hp").notNull().default(0),
  attack: integer("attack").notNull().default(0),
  intelligence: integer("intelligence").notNull().default(0),
  dexterity: integer("dexterity").notNull().default(0),
  // 連続コントリビューション日数（ストリーク）。
  // 毎回計算すると重いため、同期完了時に算出した値をここに保存する
  streak: integer("streak").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
