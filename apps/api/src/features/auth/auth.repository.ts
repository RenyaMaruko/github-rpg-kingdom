import { db, sql } from "@github-rpg/db";
import { encrypt, decrypt } from "../../infrastructure/auth/encryption";

interface UserRow {
  id: string;
  github_id: number;
  username: string;
  avatar_url: string;
  access_token: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * GitHub の ID からユーザーを1件取得する。
 * 該当が無ければ null を返す。アクセストークンは暗号化して保存しているため、
 * 返す前に復号する。
 */
export async function findUserByGithubId(githubId: number): Promise<UserRow | null> {
  const result = await db.execute(sql`
    SELECT id, github_id, username, avatar_url, access_token, created_at, updated_at
    FROM users
    WHERE github_id = ${githubId}
  `);

  // 該当ユーザーがいなければ null
  if (result.length === 0) {
    return null;
  }

  const row = result[0] as unknown as UserRow;
  // 返す前にアクセストークンを復号する
  if (row.access_token) {
    row.access_token = decrypt(row.access_token);
  }
  return row;
}

/**
 * ユーザーを upsert する（github_id が既にあれば更新、無ければ挿入）。
 * OAuth ログイン時に呼ばれ、最新のユーザー情報とトークンを保存する。
 */
export async function upsertUser(params: {
  githubId: number;
  username: string;
  avatarUrl: string;
  accessToken: string;
}): Promise<UserRow> {
  // 保存前にアクセストークンを暗号化する
  const encryptedToken = encrypt(params.accessToken);

  const result = await db.execute(sql`
    INSERT INTO users (github_id, username, avatar_url, access_token)
    VALUES (${params.githubId}, ${params.username}, ${params.avatarUrl}, ${encryptedToken})
    ON CONFLICT (github_id) DO UPDATE SET
      username = EXCLUDED.username,
      avatar_url = EXCLUDED.avatar_url,
      access_token = EXCLUDED.access_token,
      updated_at = NOW()
    RETURNING id, github_id, username, avatar_url, access_token, created_at, updated_at
  `);

  const row = result[0] as unknown as UserRow;
  // 返却する行のアクセストークンを復号する
  if (row.access_token) {
    row.access_token = decrypt(row.access_token);
  }
  return row;
}
