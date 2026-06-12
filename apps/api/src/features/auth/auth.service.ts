import {
  getGitHubAuthUrl,
  exchangeCodeForToken,
  getGitHubUser,
} from "../../infrastructure/github/github-oauth";
import { createJWT } from "../../infrastructure/auth/jwt";
import { saveOAuthState, verifyAndConsumeOAuthState } from "../../infrastructure/auth/state-store";
import { upsertUser } from "./auth.repository";

/**
 * GitHub OAuth の認可 URL を生成する。
 * CSRF 対策の state を発行して保存し、その state を含む URL を返す。
 */
export function generateAuthUrl(): string {
  const state = crypto.randomUUID();
  saveOAuthState(state);
  return getGitHubAuthUrl(state);
}

/**
 * OAuth コールバックで受け取った state を検証する。
 * 検証は1回限り（消費される）で、有効なら true を返す。
 */
export function verifyOAuthState(state: string): boolean {
  return verifyAndConsumeOAuthState(state);
}

/**
 * OAuth コールバックの本処理。
 * 認可コードをトークンに交換 → GitHub ユーザー情報を取得 → DB に保存 → JWT を発行する。
 */
export async function handleOAuthCallback(code: string): Promise<{
  token: string;
  user: {
    id: string;
    githubId: number;
    username: string;
    avatarUrl: string;
  };
}> {
  // 認可コードを GitHub のアクセストークンに交換
  const accessToken = await exchangeCodeForToken(code);

  // GitHub のユーザー情報を取得
  const githubUser = await getGitHubUser(accessToken);

  // ユーザーを DB に upsert
  const dbUser = await upsertUser({
    githubId: githubUser.id,
    username: githubUser.login,
    avatarUrl: githubUser.avatar_url,
    accessToken,
  });

  // JWT を発行
  const token = await createJWT({
    sub: dbUser.id,
    githubId: githubUser.id,
    username: githubUser.login,
    avatarUrl: githubUser.avatar_url,
  });

  return {
    token,
    user: {
      id: dbUser.id,
      githubId: githubUser.id,
      username: githubUser.login,
      avatarUrl: githubUser.avatar_url,
    },
  };
}
