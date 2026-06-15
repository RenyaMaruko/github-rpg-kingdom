import { graphqlQuery } from "./github.client";
import type {
  UserContributionsData,
  ContributionsCollection,
  ContributionCalendar,
  AllYearsContributionsData,
  MergedPRsData,
  FetchedGitHubData,
  ParsedActivity,
} from "./github.types";

// 1リクエストにまとめて取得する年数の上限（初期値）。
// GitHub の contributionsCollection は from/to が1年を超えるとエラーになるため、
// 年ごとにエイリアスを分けて1リクエストに詰め込む。年数 ×（リポジトリ別内訳 + 草カレンダーの
// 週×日ノード）でノードが増えると複雑度エラーになり得るので、エラー時はこの値を半減して
// フォールバックする。草カレンダーを各年に含めた分ノードが増えたため、初期値は控えめにする。
const MAX_YEARS_PER_REQUEST = 5;

// 1年分の contributionsCollection から取得するフィールド片。
// 各年のエイリアス（y2015 等）でこのフラグメント相当を展開して使う。
// 草カレンダー（contributionCalendar）も各年分まとめてここで取得する。
// GitHub の草は「年単位フル表示＋年切替」が仕様なので、アカウント作成年〜現在年の
// 全年分の日次データが必要になる。年エイリアスで1リクエストに詰め込むことで
// 追加リクエストを増やさずに全年分の草を取得する。
const YEAR_FIELDS = `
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
    repository { nameWithOwner owner { login } isFork }
    contributions { totalCount }
  }
  pullRequestContributionsByRepository(maxRepositories: 100) {
    repository { nameWithOwner owner { login } isFork }
    contributions { totalCount }
  }
  pullRequestReviewContributionsByRepository(maxRepositories: 100) {
    repository { nameWithOwner owner { login } isFork }
    contributions { totalCount }
  }
  issueContributionsByRepository(maxRepositories: 100) {
    repository { nameWithOwner owner { login } isFork }
    contributions { totalCount }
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

// 1年分の取得期間（その年の from / to）と、エイリアスに使う年。
interface YearRange {
  year: number;
  from: string; // ISO 8601
  to: string; // ISO 8601
}

/**
 * アカウント作成日（createdAt）から現在までを、1年ごとの期間に分割する。
 *
 * - 作成年の from は createdAt そのもの（年初ではなくアカウント作成時刻）
 * - 今年の to は「今」
 * - それ以外の年は その年の 1/1 00:00:00Z 〜 12/31 23:59:59Z
 *
 * contributionsCollection は from/to が1年を超えるとエラーになるため、
 * 各期間が必ず1年以内に収まるように区切る。単体テスト用に純粋関数として export。
 */
export function buildYearRanges(createdAt: string, now: Date): YearRange[] {
  const createdDate = new Date(createdAt);
  const startYear = createdDate.getUTCFullYear();
  const endYear = now.getUTCFullYear();

  const ranges: YearRange[] = [];

  // 作成年から今年まで1年ずつ範囲を作る
  for (let year = startYear; year <= endYear; year++) {
    // from: 作成年なら createdAt、それ以外はその年の年初（UTC）
    const from =
      year === startYear
        ? createdDate.toISOString()
        : new Date(Date.UTC(year, 0, 1, 0, 0, 0)).toISOString();

    // to: 今年なら「今」、それ以外はその年の年末（UTC）
    const to =
      year === endYear
        ? now.toISOString()
        : new Date(Date.UTC(year, 11, 31, 23, 59, 59)).toISOString();

    ranges.push({ year, from, to });
  }

  return ranges;
}

/**
 * 複数年の YearRange をまとめて取得する GraphQL クエリを組み立てる。
 *
 * 生成されるクエリの形:
 *   query($username: String!) {
 *     user(login: $username) {
 *       login
 *       createdAt
 *       y2023: contributionsCollection(from: "...", to: "...") { ...YEAR_FIELDS }
 *       y2024: contributionsCollection(from: "...", to: "...") { ...YEAR_FIELDS }
 *     }
 *   }
 *
 * from / to は DateTime リテラルとして JSON.stringify でエスケープして埋め込む。
 */
function buildAllYearsQuery(ranges: YearRange[]): string {
  const yearFields = ranges
    .map((range) => {
      const from = JSON.stringify(range.from);
      const to = JSON.stringify(range.to);
      return `y${range.year}: contributionsCollection(from: ${from}, to: ${to}) {${YEAR_FIELDS}}`;
    })
    .join("\n");

  return `
    query($username: String!) {
      user(login: $username) {
        login
        createdAt
${yearFields}
      }
    }
  `;
}

/**
 * 全期間（アカウント作成時〜現在）の集計データを取得する。
 *
 * 流れ:
 * 1. まず createdAt を取得し、作成年から現在までの YearRange を作る
 * 2. 全年を1リクエストにまとめて取得を試みる
 * 3. 複雑度エラー等で失敗したら「1リクエストあたりの年数」を半減して分割取得する
 *
 * 取得した各年の collection を配列で返す。合算は呼び出し元の純粋関数で行う。
 */
async function fetchAllYearsContributions(
  accessToken: string,
  username: string
): Promise<{
  collections: ContributionsCollection[];
  periodStart: string;
}> {
  const now = new Date();

  // 1. まず createdAt を取得する（年範囲の起点に必要）
  const createdAt = await fetchAccountCreatedAt(accessToken, username);
  const ranges = buildYearRanges(createdAt, now);

  // 2. 各年の collection を集める。バッチサイズ（1リクエストの年数）を
  //    エラー時に半減させながら全範囲を取り切る。
  const collections: ContributionsCollection[] = [];
  await collectYearsWithFallback(
    accessToken,
    username,
    ranges,
    MAX_YEARS_PER_REQUEST,
    collections
  );

  // periodStart は作成日（YYYY-MM-DD）。リポジトリ別集計の activity_date に使う。
  return {
    collections,
    periodStart: new Date(createdAt).toISOString().split("T")[0],
  };
}

/**
 * アカウント作成日（createdAt）を取得する軽量クエリ。
 */
async function fetchAccountCreatedAt(
  accessToken: string,
  username: string
): Promise<string> {
  const data = await graphqlQuery<{ user: { createdAt: string } }>(
    accessToken,
    `query($username: String!) { user(login: $username) { createdAt } }`,
    { username }
  );
  return data.user.createdAt;
}

/**
 * 指定した年範囲をまとめて取得する。複雑度エラー等で失敗した場合は、
 * 1リクエストあたりの年数（chunkYears）を半分にして再帰的に分割取得する。
 *
 * collaborators 取得（github.collaborators.ts）と同じ「半分ずつ割る」方式。
 * 1年単位まで割っても失敗する場合はその年を諦める（全体は止めない）。
 */
async function collectYearsWithFallback(
  accessToken: string,
  username: string,
  ranges: YearRange[],
  chunkYears: number,
  out: ContributionsCollection[]
): Promise<void> {
  if (ranges.length === 0) {
    return;
  }

  // 年範囲を chunkYears 件ずつのバッチに分けて順に取得する
  for (let i = 0; i < ranges.length; i += chunkYears) {
    const batch = ranges.slice(i, i + chunkYears);
    try {
      const collections = await fetchYearBatch(accessToken, username, batch);
      out.push(...collections);
    } catch (err) {
      // これ以上分割できない（1年単位）なら、その年は諦める
      if (batch.length <= 1) {
        console.error(
          `Contributions fetch failed for year ${batch[0]?.year} (skipped):`,
          err
        );
        continue;
      }
      // バッチサイズを半分に落として再試行する
      const nextChunk = Math.ceil(batch.length / 2);
      await collectYearsWithFallback(
        accessToken,
        username,
        batch,
        nextChunk,
        out
      );
    }
  }
}

/**
 * 1バッチ分（複数年）の contributionsCollection を取得し、
 * 年エイリアスから collection 配列を取り出して返す。
 */
async function fetchYearBatch(
  accessToken: string,
  username: string,
  batch: YearRange[]
): Promise<ContributionsCollection[]> {
  const query = buildAllYearsQuery(batch);
  const data = await graphqlQuery<AllYearsContributionsData>(
    accessToken,
    query,
    { username }
  );

  // 各年エイリアス（yXXXX）から collection を取り出す。
  // 権限等で欠ける年があっても安全に読み飛ばす。
  const collections: ContributionsCollection[] = [];
  for (const range of batch) {
    const collection = data.user[`y${range.year}`] as
      | ContributionsCollection
      | undefined;
    if (collection) {
      collections.push(collection);
    }
  }
  return collections;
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

// リポジトリ別内訳の1エントリ（commit/pr/review/issue で共通の形）。
type RepoEntry = ContributionsCollection["commitContributionsByRepository"][number];

/**
 * 複数のリポジトリ別内訳配列を、リポジトリ単位で合算する。
 *
 * 同じ nameWithOwner のリポジトリは totalCount を足し合わせる。
 * isFork / owner はリポジトリ単位で保持する（OSS判定 isOwnRepo に必要）。
 * 単体テスト用に純粋関数として export。
 */
export function mergeRepoEntries(lists: RepoEntry[][]): RepoEntry[] {
  // nameWithOwner をキーに合算する
  const merged = new Map<string, RepoEntry>();

  for (const list of lists) {
    for (const entry of list) {
      const key = entry.repository.nameWithOwner;
      const existing = merged.get(key);
      if (existing) {
        // 同じリポジトリは件数を加算する
        existing.contributions.totalCount += entry.contributions.totalCount;
      } else {
        // 初出はコピーして格納（元データを破壊しないようにする）
        merged.set(key, {
          repository: {
            nameWithOwner: entry.repository.nameWithOwner,
            owner: { login: entry.repository.owner.login },
            isFork: entry.repository.isFork,
          },
          contributions: { totalCount: entry.contributions.totalCount },
        });
      }
    }
  }

  return Array.from(merged.values());
}

/**
 * 全年分の contributionCalendar を、1つのカレンダー（全年分の日次データ）にまとめる。
 *
 * 各年の weeks.contributionDays をすべて集め、日付（date）をキーに重複排除する。
 * 年範囲の境界（年末・年初）が隣り合う年でわずかに重なる場合があるため、同じ日付は
 * 最後に出てきた値で上書きする（同じ日付なら値は同一のはずなので実害はない）。
 *
 * 戻り値は date 昇順に並べた1週（weeks[0]）にまとめる。日次レコード化
 * （parseContributionActivities）は週の構造に依存せず全 contributionDays を走査するため、
 * 1週にまとめても問題ない。単体テスト用に純粋関数として export。
 */
export function mergeYearCalendars(
  collections: ContributionsCollection[]
): ContributionCalendar {
  // 日付 -> 件数 のマップで全年分を重複排除しながら集める
  const dayMap = new Map<string, number>();

  for (const collection of collections) {
    const calendar = collection.contributionCalendar;
    if (!calendar) continue;
    for (const week of calendar.weeks) {
      for (const day of week.contributionDays) {
        dayMap.set(day.date, day.contributionCount);
      }
    }
  }

  // 日付昇順に並べて1週にまとめる
  const days = Array.from(dayMap.entries())
    .map(([date, contributionCount]) => ({ date, contributionCount }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const totalContributions = days.reduce(
    (sum, d) => sum + d.contributionCount,
    0
  );

  return {
    totalContributions,
    weeks: [{ contributionDays: days }],
  };
}

/**
 * 全年分の contributionsCollection を、1つの合算済み collection にまとめる。
 *
 * - 総数（totalCommitContributions 等）は全年を単純合算
 * - リポジトリ別内訳は mergeRepoEntries でリポジトリ単位に合算
 * - contributionCalendar は引数で渡された「全年分の日次カレンダー」をそのまま使う
 *   （草はアカウント作成年〜現在年の全年分を保存する仕様）
 *
 * 合算結果は ContributionsCollection 形なので、既存の parseContributionActivities に
 * そのまま渡して活動レコード化できる。単体テスト用に純粋関数として export。
 */
export function aggregateYearCollections(
  collections: ContributionsCollection[],
  calendar: ContributionsCollection["contributionCalendar"]
): ContributionsCollection {
  // 総数を全年で合算する
  const totals = collections.reduce(
    (acc, c) => {
      acc.commit += c.totalCommitContributions;
      acc.pr += c.totalPullRequestContributions;
      acc.review += c.totalPullRequestReviewContributions;
      acc.issue += c.totalIssueContributions;
      return acc;
    },
    { commit: 0, pr: 0, review: 0, issue: 0 }
  );

  // リポジトリ別内訳を種別ごとに全年合算する
  return {
    totalCommitContributions: totals.commit,
    totalPullRequestContributions: totals.pr,
    totalPullRequestReviewContributions: totals.review,
    totalIssueContributions: totals.issue,
    // 草カレンダーは全年分をまとめたものをそのまま使う
    contributionCalendar: calendar,
    commitContributionsByRepository: mergeRepoEntries(
      collections.map((c) => c.commitContributionsByRepository)
    ),
    pullRequestContributionsByRepository: mergeRepoEntries(
      collections.map((c) => c.pullRequestContributionsByRepository)
    ),
    pullRequestReviewContributionsByRepository: mergeRepoEntries(
      collections.map((c) => c.pullRequestReviewContributionsByRepository)
    ),
    issueContributionsByRepository: mergeRepoEntries(
      collections.map((c) => c.issueContributionsByRepository)
    ),
  };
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
  // 全期間の集計データ（草カレンダー込み）とマージ済み PR を並列に取得する。
  // - 全期間の集計: サマリー数値・リポジトリ別内訳（村の建物・OSS判定）・全年分の草カレンダー
  // - 草カレンダーは各年の contributionsCollection に含めて取得済み（追加リクエスト不要）
  const [allYearsResult, mergedPRData] = await Promise.all([
    fetchAllYearsContributions(accessToken, username),
    fetchMergedPRs(accessToken, username),
  ]);

  // 全年分の草カレンダーを1つにまとめる（アカウント作成年〜現在年の全日次データ）
  const fullCalendar = mergeYearCalendars(allYearsResult.collections);

  // 全年の collection を合算して1つの collection にまとめる。
  // 草カレンダーは全年分をまとめたものを差し込む。
  const collection = aggregateYearCollections(
    allYearsResult.collections,
    fullCalendar
  );

  // 合算済みデータを既存のパース関数に渡して活動レコード化する。
  // リポジトリ別集計の activity_date には作成日（periodStart）を使う。
  const aggregatedData: UserContributionsData = {
    user: { login: username, contributionsCollection: collection },
  };
  const contributionActivities = parseContributionActivities(
    aggregatedData,
    allYearsResult.periodStart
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
