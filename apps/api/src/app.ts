import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoute } from "./features/auth/auth.route";
import { usersRoute } from "./features/users/users.route";
import { createActivitiesRoute } from "./features/activities/activities.route";
import { getUserStreak } from "./features/activities/activities.service";
import { charactersRoute } from "./features/characters/characters.route";
import { generateOrUpdateCharacter } from "./features/characters/characters.service";
import { rankingRoute } from "./features/ranking/ranking.route";
import { villagesRoute } from "./features/villages/villages.route";
import {
  generateOrUpdateVillage,
  saveVillageMembers,
} from "./features/villages/villages.service";
import { fetchCollaboratorMembers } from "./infrastructure/github/github.collaborators";
import {
  getUserAccessToken,
  getUserAvatarUrl,
} from "./infrastructure/auth/user-credentials";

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
    // 連続日数（streak）は activities feature が算出した値を取得し、
    // キャラクター生成時に characters テーブルへ保存する。
    // ランキングで毎回計算しなくて済むよう、ここで一度だけ求めて永続化する。
    const streak = await getUserStreak(userId);
    await generateOrUpdateCharacter(userId, summary, streak);

    // 村の人口は「協働メンバーのユニーク数」、住人一覧はその login + avatar。
    // GitHub API（collaborators）から人口と住人リストをまとめて取得する。
    // GitHub API 呼び出しは infrastructure に隔離する規約に従い、ここで取得して村サービスに渡す。
    // 取得に失敗しても同期全体を止めないよう、人口は undefined にして
    // 村サービス側で前回値 or 最低1人にフォールバックさせる（安全側に倒す）。
    let population: number | undefined;
    try {
      const accessToken = await getUserAccessToken(userId);
      if (accessToken) {
        // 自分のアバターは既知の値（users テーブル）を使い、GitHub への追加取得はしない
        const selfAvatarUrl = (await getUserAvatarUrl(userId)) ?? "";
        const result = await fetchCollaboratorMembers(
          accessToken,
          username,
          selfAvatarUrl
        );
        population = result.population;

        // 住人を village_members に冪等保存する（取得できたときのみ）
        await saveVillageMembers(userId, result.members);
      }
    } catch (err) {
      console.error("Collaborator fetch failed (fallback applied):", err);
      population = undefined;
    }

    await generateOrUpdateVillage(userId, username, summary, population);
  });

  // 各 feature のルートをパスごとにマウント
  const routes = app
    .route("/auth", authRoute)
    .route("/users", usersRoute)
    .route("/activities", activitiesRoute)
    .route("/characters", charactersRoute)
    .route("/villages", villagesRoute)
    .route("/rankings", rankingRoute);

  return routes;
}

export type AppType = ReturnType<typeof createApp>;
