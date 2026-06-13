// API サーバーのエントリーポイント。
// Hono アプリを起動する。
// 同期はユーザーの初回ログインと「更新」ボタンによる手動同期のみで行い、
// 定期的な自動同期は持たない（サイトを開いていない間の自動更新は Phase2 の Webhook で導入する）。
import { serve } from "@hono/node-server";
import dotenv from "dotenv";

// ルート直下の .env を読み込む（他モジュールの読み込み前に実行する必要がある）
dotenv.config({ path: "../../.env" });

import { createApp } from "./app";

export type { AppType } from "./app";

const app = createApp();

// 指定ポート（未設定なら 3000）でサーバーを起動
const port = Number(process.env.PORT) || 3000;
console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
