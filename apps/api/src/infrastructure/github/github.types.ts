/**
 * GitHub GraphQL API response types
 */

export interface GitHubGraphQLResponse<T> {
  data: T;
  errors?: Array<{
    message: string;
    type?: string;
    path?: string[];
  }>;
}

export interface ContributionCalendar {
  totalContributions: number;
  weeks: Array<{
    contributionDays: Array<{
      date: string;
      contributionCount: number;
    }>;
  }>;
}

export interface ContributionsCollection {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  totalIssueContributions: number;
  contributionCalendar: ContributionCalendar;
  commitContributionsByRepository: Array<{
    repository: {
      nameWithOwner: string;
      owner: {
        login: string;
      };
      isFork: boolean;
    };
    contributions: {
      totalCount: number;
    };
  }>;
  pullRequestContributionsByRepository: Array<{
    repository: {
      nameWithOwner: string;
      owner: {
        login: string;
      };
      isFork: boolean;
    };
    contributions: {
      totalCount: number;
    };
  }>;
  pullRequestReviewContributionsByRepository: Array<{
    repository: {
      nameWithOwner: string;
      owner: {
        login: string;
      };
      isFork: boolean;
    };
    contributions: {
      totalCount: number;
    };
  }>;
  issueContributionsByRepository: Array<{
    repository: {
      nameWithOwner: string;
      owner: {
        login: string;
      };
      isFork: boolean;
    };
    contributions: {
      totalCount: number;
    };
  }>;
}

export interface UserContributionsData {
  user: {
    login: string;
    contributionsCollection: ContributionsCollection;
  };
}

export interface MergedPRsData {
  user: {
    pullRequests: {
      totalCount: number;
      nodes: Array<{
        mergedAt: string;
        repository: {
          nameWithOwner: string;
          owner: {
            login: string;
          };
        };
      }>;
      pageInfo: {
        hasNextPage: boolean;
        endCursor: string | null;
      };
    };
  };
}

/**
 * Parsed activity data ready for DB insertion
 */
export interface ParsedActivity {
  activityDate: string;
  repositoryName: string;
  isOwnRepo: boolean;
  actionType: "commit" | "pr_created" | "pr_merged" | "review" | "issue";
  count: number;
}

export interface FetchedGitHubData {
  totalCommits: number;
  totalPRsCreated: number;
  totalPRsMerged: number;
  totalReviews: number;
  totalIssues: number;
  activities: ParsedActivity[];
}
