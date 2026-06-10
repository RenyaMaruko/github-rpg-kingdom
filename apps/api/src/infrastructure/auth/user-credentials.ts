import { db, sql } from "@github-rpg/db";
import { decrypt } from "./encryption";

/**
 * Infrastructure-level function to retrieve a user's GitHub access token.
 * This is placed in infrastructure (not a feature) so that any feature's
 * route layer can use it without violating the "features must not import
 * from each other" rule.
 */
export async function getUserAccessToken(userId: string): Promise<string | null> {
  const result = await db.execute(sql`
    SELECT access_token
    FROM users
    WHERE id = ${userId}
  `);

  if (result.length === 0) {
    return null;
  }

  const row = result[0] as unknown as { access_token: string };
  if (!row.access_token) {
    return null;
  }

  return decrypt(row.access_token);
}
