import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

import { authRoute } from "./features/auth/auth.route";
import { usersRoute } from "./features/users/users.route";

const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.VITE_APP_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.get("/", (c) => c.json({ message: "GitHub RPG Kingdom API" }));

const routes = app
  .route("/auth", authRoute)
  .route("/users", usersRoute);

export type AppType = typeof routes;

const port = Number(process.env.PORT) || 3000;
console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
