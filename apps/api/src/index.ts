// API サーバーのエントリーポイント。
// Hono アプリを起動し、定期的なバックグラウンド同期も開始する。
import { serve } from "@hono/node-server";
import dotenv from "dotenv";

// ルート直下の .env を読み込む（他モジュールの読み込み前に実行する必要がある）
dotenv.config({ path: "../../.env" });

import { createApp } from "./app";
import { startBackgroundSync } from "./jobs/github-sync.job";
import { generateOrUpdateCharacter } from "./features/characters/characters.service";
import { generateOrUpdateVillage } from "./features/villages/villages.service";

export type { AppType } from "./app";

const app = createApp();

// 指定ポート（未設定なら 3000）でサーバーを起動
const port = Number(process.env.PORT) || 3000;
console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});

// activities ルートと同じ同期完了コールバックを渡してバックグラウンド同期を開始する。
// これによりバックグラウンド同期の完了時にもキャラクターと村が更新される。
startBackgroundSync(async (userId, username, summary) => {
  await generateOrUpdateCharacter(userId, summary);
  await generateOrUpdateVillage(userId, username, summary);
});
