import { serve } from "@hono/node-server";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

import { createApp } from "./app";

export type { AppType } from "./app";

const app = createApp();

const port = Number(process.env.PORT) || 3000;
console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
