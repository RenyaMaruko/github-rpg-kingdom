import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoute } from "./features/auth/auth.route";
import { usersRoute } from "./features/users/users.route";
import { createActivitiesRoute } from "./features/activities/activities.route";
import { charactersRoute } from "./features/characters/characters.route";
import { generateOrUpdateCharacter } from "./features/characters/characters.service";
import { villagesRoute } from "./features/villages/villages.route";
import { generateOrUpdateVillage } from "./features/villages/villages.service";

/**
 * Hono アプリケーションを組み立てて返すコンポジションルート。
 * 全 feature のルートをここでまとめてマウントし、feature 間の依存もここで配線する。
 */
export function createApp() {
  const app = new Hono();

  // 全リクエストにロガーと CORS を適用
  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    })
  );

  // ヘルスチェック兼ルートエンドポイント
  app.get("/", (c) => c.json({ message: "GitHub RPG Kingdom API" }));

  // feature 間の依存はこのコンポジションルートで配線する。
  // activities ルートには同期完了後の処理をコールバックとして渡し、
  // activities feature から他 feature を直接 import しないようにする。
  // 同期完了後にキャラクターと村の両方を生成・更新する。
  const activitiesRoute = createActivitiesRoute(async (userId, username, summary) => {
    await generateOrUpdateCharacter(userId, summary);
    await generateOrUpdateVillage(userId, username, summary);
  });

  // 各 feature のルートをパスごとにマウント
  const routes = app
    .route("/auth", authRoute)
    .route("/users", usersRoute)
    .route("/activities", activitiesRoute)
    .route("/characters", charactersRoute)
    .route("/villages", villagesRoute);

  return routes;
}

export type AppType = ReturnType<typeof createApp>;
