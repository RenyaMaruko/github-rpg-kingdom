import { graphqlQuery } from "./github.client";
import type {
  UserContributionsData,
  MergedPRsData,
  FetchedGitHubData,
  ParsedActivity,
} from "./github.types";

/**
 * 指定した1年間のユーザーのコントリビューションデータを取得する GraphQL クエリ。
 * コミット・作成PR・レビュー・Issue をすべてリポジトリ単位で内訳付きで取得する。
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
 * マージ済み PR（pr_merged の件数）を取得する GraphQL クエリ。
 * contributionsCollection は「作成された PR 数」しか返さないため、
 * マージ済み PR を数えるには別途このクエリが必要になる。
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
 * リポジトリが本人のもの（own repo）か、他人のもの（OSS貢献）かを判定する。
 * 大文字小文字を無視してオーナー名とユーザー名を比較する。
 */
function isOwnRepository(repoOwner: string, username: string): boolean {
  return repoOwner.toLowerCase() === username.toLowerCase();
}

/**
 * 直近1年（365日）のコントリビューションデータを取得する。
 * GitHub の contributionsCollection は1年以内の範囲しか扱えない。
 * 取得データと期間の開始日の両方を返す。
 */
async function fetchContributions(
  accessToken: string,
  username: string
): Promise<{ data: UserContributionsData; periodStart: string }> {
  // 取得期間を「今から1年前〜現在」に設定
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

  // periodStart は YYYY-MM-DD 形式の日付文字列にして返す
  return {
    data,
    periodStart: oneYearAgo.toISOString().split("T")[0],
  };
}

/**
 * マージ済み PR をページネーションしながら取得する。
 * 最大 500 件（100件 × 5ページ）まで取得する。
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
  const maxPages = 5; // 最大5ページ（500件）まで

  // ページ送りしながら最大ページ数まで取得を繰り返す
  for (let page = 0; page < maxPages; page++) {
    const variables: Record<string, unknown> = { username, after };
    const data = await graphqlQuery<MergedPRsData>(
      accessToken,
      MERGED_PRS_QUERY,
      variables
    );

    totalCount = data.user.pullRequests.totalCount;

    // 各 PR を、リポジトリが本人のものかどうかの判定とともに蓄積
    for (const pr of data.user.pullRequests.nodes) {
      if (pr.mergedAt && pr.repository) {
        allPRs.push({
          mergedAt: pr.mergedAt,
          repositoryName: pr.repository.nameWithOwner,
          isOwnRepo: isOwnRepository(pr.repository.owner.login, username),
        });
      }
    }

    // 次ページが無ければ終了、あればカーソルを進める
    if (!data.user.pullRequests.pageInfo.hasNextPage) {
      break;
    }
    after = data.user.pullRequests.pageInfo.endCursor;
  }

  return { totalCount, prs: allPRs };
}

/**
 * コントリビューションデータをリポジトリ単位の活動レコードに変換する。
 *
 * GitHub の contributionsCollection が提供するのは以下:
 * - contributionCalendar: 日ごとの合計コントリビューション数（全リポジトリ・全種別の合算）
 * - *ByRepository: 期間全体でのリポジトリごとの合計件数（日別内訳は無し）
 *
 * リポジトリ単位のデータには日別の粒度が無いため、日付の分布は contributionCalendar の
 * 日次データから取り出す。リポジトリ単位の集計データ（commit / pr_created / review / issue）
 * については、「これは期間全体の集計値である」ことを明示するために期間の開始日を
 * activity_date として使う。
 *
 * 単体テスト用に純粋関数として export している。
 */
export function parseContributionActivities(
  data: UserContributionsData,
  periodStartDate?: string
): ParsedActivity[] {
  const activities: ParsedActivity[] = [];
  const username = data.user.login;
  const collection = data.user.contributionsCollection;

  // 日別の活動レコードには contributionCalendar の日次データを使う。
  // これにより実際の日付分布をそのまま残せる。
  const calendar = collection.contributionCalendar;
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      // 件数が0の日は記録しない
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

  // リポジトリ単位のデータには、期間全体の集計値であることを示すため期間開始日を使う。
  // GitHub API はリポジトリ×日単位の粒度を提供しないため、「今日」を使うより
  // 期間開始日を使うほうが実態に近い。
  const aggregatedDate = periodStartDate || new Date().toISOString().split("T")[0];

  // リポジトリ別のコミット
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

  // リポジトリ別の作成PR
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

  // リポジトリ別のレビュー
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

  // リポジトリ別の Issue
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
 * マージ済み PR を、リポジトリと日付ごとにまとめた活動レコードに変換する。
 * 単体テスト用に純粋関数として export している。
 */
export function parseMergedPRActivities(
  prs: Array<{
    mergedAt: string;
    repositoryName: string;
    isOwnRepo: boolean;
  }>
): ParsedActivity[] {
  // 日付 + リポジトリ単位でまとめる
  const grouped = new Map<string, ParsedActivity>();

  for (const pr of prs) {
    // mergedAt の ISO 文字列から日付部分（YYYY-MM-DD）だけ取り出す
    const date = pr.mergedAt.split("T")[0];
    const key = `${date}:${pr.repositoryName}:pr_merged`;

    // 同じ日・同じリポジトリなら件数を加算、初出ならレコードを新規作成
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
 * メイン関数: ユーザーの GitHub 活動データをすべて取得する。
 * 合計値のサマリーと、リポジトリ単位の詳細な活動レコードの両方を返す。
 */
export async function fetchAllGitHubData(
  accessToken: string,
  username: string
): Promise<FetchedGitHubData> {
  // コントリビューションとマージ済み PR を並列に取得
  const [contributionsResult, mergedPRData] = await Promise.all([
    fetchContributions(accessToken, username),
    fetchMergedPRs(accessToken, username),
  ]);

  const collection = contributionsResult.data.user.contributionsCollection;

  // 実際の期間開始日を渡してコントリビューションを活動レコードに変換
  const contributionActivities = parseContributionActivities(
    contributionsResult.data,
    contributionsResult.periodStart
  );

  // マージ済み PR を活動レコードに変換
  const mergedPRActivities = parseMergedPRActivities(mergedPRData.prs);

  // すべての活動レコードを結合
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
