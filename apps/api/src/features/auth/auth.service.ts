import {
  getGitHubAuthUrl,
  exchangeCodeForToken,
  getGitHubUser,
} from "../../infrastructure/github/github-oauth";
import { createJWT } from "../../infrastructure/auth/jwt";
import { saveOAuthState, verifyAndConsumeOAuthState } from "../../infrastructure/auth/state-store";
import { upsertUser } from "./auth.repository";

export function generateAuthUrl(): string {
  const state = crypto.randomUUID();
  saveOAuthState(state);
  return getGitHubAuthUrl(state);
}

export function verifyOAuthState(state: string): boolean {
  return verifyAndConsumeOAuthState(state);
}

export async function handleOAuthCallback(code: string): Promise<{
  token: string;
  user: {
    id: string;
    githubId: number;
    username: string;
    avatarUrl: string;
  };
}> {
  // Exchange code for GitHub access token
  const accessToken = await exchangeCodeForToken(code);

  // Get GitHub user info
  const githubUser = await getGitHubUser(accessToken);

  // Upsert user in DB
  const dbUser = await upsertUser({
    githubId: githubUser.id,
    username: githubUser.login,
    avatarUrl: githubUser.avatar_url,
    accessToken,
  });

  // Generate JWT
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
