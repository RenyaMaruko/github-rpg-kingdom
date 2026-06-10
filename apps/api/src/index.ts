import { serve } from "@hono/node-server";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

import { createApp } from "./app";
import { startBackgroundSync } from "./jobs/github-sync.job";
import { generateOrUpdateCharacter } from "./features/characters/characters.service";
import { generateOrUpdateVillage } from "./features/villages/villages.service";

export type { AppType } from "./app";

const app = createApp();

const port = Number(process.env.PORT) || 3000;
console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});

// Start background sync with the same post-sync callback used by the activities route.
// This ensures character and village are updated when background sync completes.
startBackgroundSync(async (userId, username, summary) => {
  await generateOrUpdateCharacter(userId, summary);
  await generateOrUpdateVillage(userId, username, summary);
});
