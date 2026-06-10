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

export function createApp() {
  const app = new Hono();

  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    })
  );

  app.get("/", (c) => c.json({ message: "GitHub RPG Kingdom API" }));

  // Wire cross-feature dependencies at the composition root.
  // The activities route receives a callback for post-sync processing,
  // avoiding direct feature-to-feature imports within the activities feature.
  // Both character and village are generated/updated after sync completes.
  const activitiesRoute = createActivitiesRoute(async (userId, username, summary) => {
    await generateOrUpdateCharacter(userId, summary);
    await generateOrUpdateVillage(userId, username, summary);
  });

  const routes = app
    .route("/auth", authRoute)
    .route("/users", usersRoute)
    .route("/activities", activitiesRoute)
    .route("/characters", charactersRoute)
    .route("/villages", villagesRoute);

  return routes;
}

export type AppType = ReturnType<typeof createApp>;
