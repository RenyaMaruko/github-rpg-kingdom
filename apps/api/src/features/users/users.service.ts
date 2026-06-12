import { findUserById } from "./users.repository";

/**
 * ユーザーのプロフィールを取得する。
 * DB 行のスネークケースをレスポンス用のキャメルケースに整形して返す。
 * ユーザーが存在しなければ null を返す。
 */
export async function getUserProfile(userId: string) {
  const user = await findUserById(userId);

  if (!user) {
    return null;
  }

  // DB 行をレスポンス用の形に変換
  return {
    id: user.id,
    githubId: user.github_id,
    username: user.username,
    avatarUrl: user.avatar_url,
  };
}
