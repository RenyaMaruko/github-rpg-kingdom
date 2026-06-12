import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import dotenv from "dotenv";

// マイグレーション実行用に環境変数を読み込む（リポジトリルートの .env）
dotenv.config({ path: "../../.env" });

// 接続文字列は環境変数を優先し、未設定ならローカル開発用のデフォルトを使う
const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://marukorenya@localhost:5432/github_rpg_kingdom";

// migrations フォルダ内の未適用マイグレーションを順に DB へ反映する
async function main() {
  // マイグレーションは単一接続で実行する
  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client);

  console.log("Running migrations...");
  await migrate(db, { migrationsFolder: "./migrations" });
  console.log("Migrations complete!");

  // 接続を閉じて正常終了
  await client.end();
  process.exit(0);
}

// 失敗時はエラーを出力して異常終了する
main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
