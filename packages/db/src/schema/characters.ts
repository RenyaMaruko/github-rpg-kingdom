import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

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
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
