import type { GitHubGraphQLResponse } from "./github.types";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

/**
 * ユーザーのアクセストークンを使って GitHub GraphQL API にクエリを投げる共通関数。
 * HTTP エラーと GraphQL エラーの両方をここで例外にまとめる。
 */
export async function graphqlQuery<T>(
  accessToken: string,
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "User-Agent": "GitHub-RPG-Kingdom",
    },
    body: JSON.stringify({ query, variables }),
  });

  // HTTP レベルの失敗（4xx/5xx）はレスポンス本文を添えて例外にする
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `GitHub GraphQL API error: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const result = (await response.json()) as GitHubGraphQLResponse<T>;

  // HTTP は 200 でも GraphQL レベルのエラーが返ることがあるので確認する
  if (result.errors && result.errors.length > 0) {
    const errorMessages = result.errors.map((e) => e.message).join(", ");
    throw new Error(`GitHub GraphQL errors: ${errorMessages}`);
  }

  return result.data;
}
