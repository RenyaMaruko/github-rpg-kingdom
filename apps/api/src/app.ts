import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoute } from "./features/auth/auth.route";
import { usersRoute } from "./features/users/users.route";
import { activitiesRoute } from "./features/activities/activities.route";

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

  const routes = app
    .route("/auth", authRoute)
    .route("/users", usersRoute)
    .route("/activities", activitiesRoute);

  return routes;
}

export type AppType = ReturnType<typeof createApp>;
