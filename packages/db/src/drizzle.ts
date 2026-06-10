import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://marukorenya@localhost:5432/github_rpg_kingdom";

const client = postgres(connectionString);
export const db = drizzle(client);
