import { graphqlQuery } from "./github.client";
import type {
  UserContributionsData,
  MergedPRsData,
  FetchedGitHubData,
  ParsedActivity,
} from "./github.types";

/**
 * GraphQL query to fetch a user's contribution data for a given year.
 * This gets commits, PRs created, reviews, issues -- all broken down by repository.
 */
const CONTRIBUTIONS_QUERY = `
  query($username: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $username) {
      login
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            nameWithOwner
            owner { login }
            isFork
          }
          contributions {
            totalCount
          }
        }
        pullRequestContributionsByRepository(maxRepositories: 100) {
          repository {
            nameWithOwner
            owner { login }
            isFork
          }
          contributions {
            totalCount
          }
        }
        pullRequestReviewContributionsByRepository(maxRepositories: 100) {
          repository {
            nameWithOwner
            owner { login }
            isFork
          }
          contributions {
            totalCount
          }
        }
        issueContributionsByRepository(maxRepositories: 100) {
          repository {
            nameWithOwner
            owner { login }
            isFork
          }
          contributions {
            totalCount
          }
        }
      }
    }
  }
`;

/**
 * GraphQL query to fetch merged PRs (to get pr_merged count).
 * The contributionsCollection only gives us totalPullRequestContributions (created),
 * so we need a separate query for merged PRs.
 */
const MERGED_PRS_QUERY = `
  query($username: String!, $after: String) {
    user(login: $username) {
      pullRequests(states: MERGED, first: 100, after: $after, orderBy: {field: CREATED_AT, direction: DESC}) {
        totalCount
        nodes {
          mergedAt
          repository {
            nameWithOwner
            owner { login }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

/**
 * Determine if a repository belongs to the user (own repo) or is someone else's (OSS contribution).
 */
function isOwnRepository(repoOwner: string, username: string): boolean {
  return repoOwner.toLowerCase() === username.toLowerCase();
}

/**
 * Fetch contribution data for the current year (last 365 days).
 * GitHub's contributionsCollection only works within a year range.
 * Returns both the data and the period start date.
 */
async function fetchContributions(
  accessToken: string,
  username: string
): Promise<{ data: UserContributionsData; periodStart: string }> {
  const now = new Date();
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const data = await graphqlQuery<UserContributionsData>(
    accessToken,
    CONTRIBUTIONS_QUERY,
    {
      username,
      from: oneYearAgo.toISOString(),
      to: now.toISOString(),
    }
  );

  return {
    data,
    periodStart: oneYearAgo.toISOString().split("T")[0],
  };
}

/**
 * Fetch merged PR data with pagination.
 * We fetch up to 500 merged PRs (5 pages of 100).
 */
async function fetchMergedPRs(
  accessToken: string,
  username: string
): Promise<{
  totalCount: number;
  prs: Array<{
    mergedAt: string;
    repositoryName: string;
    isOwnRepo: boolean;
  }>;
}> {
  const allPRs: Array<{
    mergedAt: string;
    repositoryName: string;
    isOwnRepo: boolean;
  }> = [];
  let after: string | null = null;
  let totalCount = 0;
  const maxPages = 5; // Limit to 5 pages (500 PRs)

  for (let page = 0; page < maxPages; page++) {
    const variables: Record<string, unknown> = { username, after };
    const data = await graphqlQuery<MergedPRsData>(
      accessToken,
      MERGED_PRS_QUERY,
      variables
    );

    totalCount = data.user.pullRequests.totalCount;

    for (const pr of data.user.pullRequests.nodes) {
      if (pr.mergedAt && pr.repository) {
        allPRs.push({
          mergedAt: pr.mergedAt,
          repositoryName: pr.repository.nameWithOwner,
          isOwnRepo: isOwnRepository(pr.repository.owner.login, username),
        });
      }
    }

    if (!data.user.pullRequests.pageInfo.hasNextPage) {
      break;
    }
    after = data.user.pullRequests.pageInfo.endCursor;
  }

  return { totalCount, prs: allPRs };
}

/**
 * Parse contributions data into per-repo activity records.
 *
 * GitHub's contributionsCollection provides:
 * - contributionCalendar: daily total contributions (across all repos and types)
 * - *ByRepository: total count per repo for the entire period (no daily breakdown)
 *
 * Since the per-repo data has no daily granularity, we use the contributionCalendar's
 * daily data to distribute contributions across actual dates. For per-repo aggregated
 * data (commit, pr_created, review, issue), we use the period start date as the
 * activity_date to clearly indicate this is aggregated data for the contribution period.
 *
 * This function is exported for unit testing (pure function).
 */
export function parseContributionActivities(
  data: UserContributionsData,
  periodStartDate?: string
): ParsedActivity[] {
  const activities: ParsedActivity[] = [];
  const username = data.user.login;
  const collection = data.user.contributionsCollection;

  // Use contributionCalendar daily data for daily contribution records.
  // This preserves the actual date distribution of contributions.
  const calendar = collection.contributionCalendar;
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      if (day.contributionCount > 0) {
        activities.push({
          activityDate: day.date,
          repositoryName: "_daily_total",
          isOwnRepo: true,
          actionType: "commit",
          count: day.contributionCount,
        });
      }
    }
  }

  // For per-repo data, use the period start date to indicate this is aggregated data
  // for the entire contribution period. GitHub's API does not provide per-repo-per-day
  // granularity, so using the period start date is more accurate than using "today".
  const aggregatedDate = periodStartDate || new Date().toISOString().split("T")[0];

  // Commits by repository
  for (const entry of collection.commitContributionsByRepository) {
    if (entry.contributions.totalCount > 0) {
      activities.push({
        activityDate: aggregatedDate,
        repositoryName: entry.repository.nameWithOwner,
        isOwnRepo: isOwnRepository(entry.repository.owner.login, username),
        actionType: "commit",
        count: entry.contributions.totalCount,
      });
    }
  }

  // PRs created by repository
  for (const entry of collection.pullRequestContributionsByRepository) {
    if (entry.contributions.totalCount > 0) {
      activities.push({
        activityDate: aggregatedDate,
        repositoryName: entry.repository.nameWithOwner,
        isOwnRepo: isOwnRepository(entry.repository.owner.login, username),
        actionType: "pr_created",
        count: entry.contributions.totalCount,
      });
    }
  }

  // Reviews by repository
  for (const entry of collection.pullRequestReviewContributionsByRepository) {
    if (entry.contributions.totalCount > 0) {
      activities.push({
        activityDate: aggregatedDate,
        repositoryName: entry.repository.nameWithOwner,
        isOwnRepo: isOwnRepository(entry.repository.owner.login, username),
        actionType: "review",
        count: entry.contributions.totalCount,
      });
    }
  }

  // Issues by repository
  for (const entry of collection.issueContributionsByRepository) {
    if (entry.contributions.totalCount > 0) {
      activities.push({
        activityDate: aggregatedDate,
        repositoryName: entry.repository.nameWithOwner,
        isOwnRepo: isOwnRepository(entry.repository.owner.login, username),
        actionType: "issue",
        count: entry.contributions.totalCount,
      });
    }
  }

  return activities;
}

/**
 * Parse merged PRs into activity records, grouped by repo and date.
 * This function is exported for unit testing (pure function).
 */
export function parseMergedPRActivities(
  prs: Array<{
    mergedAt: string;
    repositoryName: string;
    isOwnRepo: boolean;
  }>
): ParsedActivity[] {
  // Group by date + repo
  const grouped = new Map<string, ParsedActivity>();

  for (const pr of prs) {
    const date = pr.mergedAt.split("T")[0];
    const key = `${date}:${pr.repositoryName}:pr_merged`;

    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(key, {
        activityDate: date,
        repositoryName: pr.repositoryName,
        isOwnRepo: pr.isOwnRepo,
        actionType: "pr_merged",
        count: 1,
      });
    }
  }

  return Array.from(grouped.values());
}

/**
 * Main function: Fetch all GitHub activity data for a user.
 * Returns both summary totals and detailed per-repo activities.
 */
export async function fetchAllGitHubData(
  accessToken: string,
  username: string
): Promise<FetchedGitHubData> {
  // Fetch contributions and merged PRs in parallel
  const [contributionsResult, mergedPRData] = await Promise.all([
    fetchContributions(accessToken, username),
    fetchMergedPRs(accessToken, username),
  ]);

  const collection = contributionsResult.data.user.contributionsCollection;

  // Parse activities from contributions data, using the actual period start date
  const contributionActivities = parseContributionActivities(
    contributionsResult.data,
    contributionsResult.periodStart
  );

  // Parse merged PR activities
  const mergedPRActivities = parseMergedPRActivities(mergedPRData.prs);

  // Combine all activities
  const activities = [...contributionActivities, ...mergedPRActivities];

  return {
    totalCommits: collection.totalCommitContributions,
    totalPRsCreated: collection.totalPullRequestContributions,
    totalPRsMerged: mergedPRData.totalCount,
    totalReviews: collection.totalPullRequestReviewContributions,
    totalIssues: collection.totalIssueContributions,
    activities,
  };
}
