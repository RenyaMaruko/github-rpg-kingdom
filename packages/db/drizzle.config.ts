import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

// マイグレーション生成用に環境変数を読み込む（リポジトリルートの .env）
dotenv.config({ path: "../../.env" });

// Drizzle Kit の設定。スキーマ定義の場所・マイグレーション出力先・接続先を指定する
export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL || "postgresql://marukorenya@localhost:5432/github_rpg_kingdom",
  },
});
