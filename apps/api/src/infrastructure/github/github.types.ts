/**
 * GitHub GraphQL API のレスポンスに対応する型定義群。
 */

// GraphQL API の共通レスポンス形（data と errors を持つ）
export interface GitHubGraphQLResponse<T> {
  data: T;
  errors?: Array<{
    message: string;
    type?: string;
    path?: string[];
  }>;
}

// コントリビューションカレンダー（日別の合計件数）
export interface ContributionCalendar {
  totalContributions: number;
  weeks: Array<{
    contributionDays: Array<{
      date: string;
      contributionCount: number;
    }>;
  }>;
}

// 期間内のコントリビューション一式（合計値とリポジトリ別の内訳）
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

// コントリビューション取得クエリのレスポンス全体
export interface UserContributionsData {
  user: {
    login: string;
    contributionsCollection: ContributionsCollection;
  };
}

// マージ済み PR 取得クエリのレスポンス全体（ページネーション情報を含む）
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
 * DB 挿入用にパース済みの活動データ。
 */
export interface ParsedActivity {
  activityDate: string;
  repositoryName: string;
  isOwnRepo: boolean;
  actionType: "commit" | "pr_created" | "pr_merged" | "review" | "issue";
  count: number;
}

// fetchAllGitHubData が返す、サマリー合計値と活動レコードをまとめた型
export interface FetchedGitHubData {
  totalCommits: number;
  totalPRsCreated: number;
  totalPRsMerged: number;
  totalReviews: number;
  totalIssues: number;
  activities: ParsedActivity[];
}
