import type { GitHubGraphQLResponse } from "./github.types";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

/**
 * Execute a GitHub GraphQL API query with the user's access token.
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

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `GitHub GraphQL API error: ${response.status} ${response.statusText} - ${text}`
    );
  }

  const result = (await response.json()) as GitHubGraphQLResponse<T>;

  if (result.errors && result.errors.length > 0) {
    const errorMessages = result.errors.map((e) => e.message).join(", ");
    throw new Error(`GitHub GraphQL errors: ${errorMessages}`);
  }

  return result.data;
}
