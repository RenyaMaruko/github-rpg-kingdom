import { db, sql } from "@github-rpg/db";

interface UserRow {
  id: string;
  github_id: number;
  username: string;
  avatar_url: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * ユーザーIDからユーザーを1件取得する。該当が無ければ null を返す。
 * auth.repository と違いアクセストークンは取得しない（プロフィール表示用）。
 */
export async function findUserById(userId: string): Promise<UserRow | null> {
  const result = await db.execute(sql`
    SELECT id, github_id, username, avatar_url, created_at, updated_at
    FROM users
    WHERE id = ${userId}
  `);

  // 該当ユーザーがいなければ null
  if (result.length === 0) {
    return null;
  }

  return result[0] as unknown as UserRow;
}
