import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

// GitHub OAuth アプリの認証情報（環境変数から取得）
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || "";
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || "";

// GitHub の OAuth 認可ページへ飛ばすための URL を組み立てる。
// CSRF 対策の state を含め、read:user と repo のスコープを要求する。
export function getGitHubAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL || "http://localhost:3000/auth/callback",
    scope: "read:user repo",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

// OAuth コールバックで受け取った認可コードをアクセストークンと交換する。
export async function exchangeCodeForToken(code: string): Promise<string> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: GITHUB_CLIENT_ID,
      client_secret: GITHUB_CLIENT_SECRET,
      code,
    }),
  });

  const data = (await response.json()) as { access_token?: string; error?: string };

  // エラー応答、またはトークンが取れなかった場合は例外を投げる
  if (data.error || !data.access_token) {
    throw new Error(`GitHub OAuth error: ${data.error || "No access token received"}`);
  }

  return data.access_token;
}

// GitHub から取得するユーザー情報の最小限のフィールド
export interface GitHubUser {
  id: number;
  login: string;
  avatar_url: string;
}

// アクセストークンを使って GitHub のログインユーザー情報を取得する。
export async function getGitHubUser(accessToken: string): Promise<GitHubUser> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  // 失敗ステータスならエラーとして扱う
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  const user = (await response.json()) as GitHubUser;
  return user;
}
