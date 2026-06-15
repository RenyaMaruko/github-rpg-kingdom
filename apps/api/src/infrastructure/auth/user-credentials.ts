import { db, sql } from "@github-rpg/db";
import { decrypt } from "./encryption";

/**
 * ユーザーの GitHub アクセストークンを取得するインフラ層の関数。
 * 「feature 同士は直接 import しない」ルールを破らずに各 feature の
 * route 層から利用できるよう、あえて feature ではなく infrastructure に置いている。
 */
export async function getUserAccessToken(userId: string): Promise<string | null> {
  // users テーブルから暗号化済みトークンを取得
  const result = await db.execute(sql`
    SELECT access_token
    FROM users
    WHERE id = ${userId}
  `);

  // 該当ユーザーがいなければ null
  if (result.length === 0) {
    return null;
  }

  // トークンが未設定なら null
  const row = result[0] as unknown as { access_token: string };
  if (!row.access_token) {
    return null;
  }

  // 暗号化されたトークンを復号して返す
  return decrypt(row.access_token);
}

/**
 * ユーザーのアバターURLを取得するインフラ層の関数。
 * 住人一覧で「自分自身」を表示する際、GitHub へ追加リクエストせず
 * 保存済みの値を使うために用意している。該当が無ければ null。
 */
export async function getUserAvatarUrl(userId: string): Promise<string | null> {
  // users テーブルからアバターURLを取得
  const result = await db.execute(sql`
    SELECT avatar_url
    FROM users
    WHERE id = ${userId}
  `);

  // 該当ユーザーがいなければ null
  if (result.length === 0) {
    return null;
  }

  const row = result[0] as unknown as { avatar_url: string };
  return row.avatar_url ?? null;
}
