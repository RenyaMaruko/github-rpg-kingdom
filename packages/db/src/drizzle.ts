import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import dotenv from "dotenv";

// DB 接続用に環境変数を読み込む（リポジトリルートの .env）
dotenv.config({ path: "../../.env" });

// 接続文字列は環境変数を優先し、未設定ならローカル開発用のデフォルトを使う
const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://marukorenya@localhost:5432/github_rpg_kingdom";

// アプリ全体で共有する Drizzle の DB クライアントを生成してエクスポートする
const client = postgres(connectionString);
export const db = drizzle(client);
