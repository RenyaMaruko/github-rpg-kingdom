import { db, sql } from "@github-rpg/db";

interface UserRow {
  id: string;
  github_id: number;
  username: string;
  avatar_url: string;
  access_token: string;
  created_at: Date;
  updated_at: Date;
}

export async function findUserByGithubId(githubId: number): Promise<UserRow | null> {
  const result = await db.execute(sql`
    SELECT id, github_id, username, avatar_url, access_token, created_at, updated_at
    FROM users
    WHERE github_id = ${githubId}
  `);

  if (result.length === 0) {
    return null;
  }

  return result[0] as unknown as UserRow;
}

export async function upsertUser(params: {
  githubId: number;
  username: string;
  avatarUrl: string;
  accessToken: string;
}): Promise<UserRow> {
  const result = await db.execute(sql`
    INSERT INTO users (github_id, username, avatar_url, access_token)
    VALUES (${params.githubId}, ${params.username}, ${params.avatarUrl}, ${params.accessToken})
    ON CONFLICT (github_id) DO UPDATE SET
      username = EXCLUDED.username,
      avatar_url = EXCLUDED.avatar_url,
      access_token = EXCLUDED.access_token,
      updated_at = NOW()
    RETURNING id, github_id, username, avatar_url, access_token, created_at, updated_at
  `);

  return result[0] as unknown as UserRow;
}
