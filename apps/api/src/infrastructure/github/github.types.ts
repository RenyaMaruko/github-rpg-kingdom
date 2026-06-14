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

// 全期間取得クエリのレスポンス全体。
// user の直下に createdAt と、年ごとのエイリアス（y2015, y2016, ...）で
// 各年の contributionsCollection がぶら下がる動的な構造になっている。
export interface AllYearsContributionsData {
  user: {
    login: string;
    createdAt: string;
    // 年エイリアス（"y2015" 等）-> その年の contributionsCollection
    [yearAlias: string]: unknown;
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

/**
 * GitHub Events API（/users/{username}/events）の1イベントを表す型。
 *
 * payload はイベント種別ごとに中身が異なるため、必要なフィールドのみを optional で持つ。
 * 重要: PushEvent の commits 配列・size は private リポジトリでは空になる（GitHub 仕様）。
 * そのため commits 詳細には依存せず、ref（ブランチ）とリポジトリ・日時だけを使う。
 */
export interface GitHubEvent {
  id: string;
  type: string;
  created_at: string;
  repo: {
    name: string; // "owner/repo" 形式
  };
  payload: {
    // PushEvent / CreateEvent 用
    ref?: string;
    ref_type?: string; // CreateEvent: "branch" / "tag" / "repository"
    // PullRequestEvent / IssuesEvent / PullRequestReviewEvent 用
    action?: string; // "opened" / "closed" など
    pull_request?: {
      title: string;
      merged?: boolean;
    };
    issue?: {
      title: string;
    };
  };
}

/**
 * Events API から取得・整形した「最近の活動」1件分。
 * DB の user_events テーブルに保存し、ダッシュボードに表示する。
 */
export interface ParsedEvent {
  githubEventId: string;
  actionType:
    | "push"
    | "pr_created"
    | "pr_merged"
    | "issue_opened"
    | "issue_closed"
    | "review"
    | "create";
  repositoryName: string;
  title: string;
  exp: number;
  occurredAt: string; // ISO 8601 文字列
}
