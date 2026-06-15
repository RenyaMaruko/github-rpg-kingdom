import { describe, it, expect } from "vitest";
import {
  parseContributionActivities,
  parseMergedPRActivities,
  buildYearRanges,
  mergeRepoEntries,
  aggregateYearCollections,
  mergeYearCalendars,
} from "./github.fetcher";
import type {
  UserContributionsData,
  ContributionsCollection,
} from "./github.types";

/**
 * テスト用に UserContributionsData のモックを生成するヘルパー。
 * 各リポジトリの内訳やカレンダー日次データを overrides で差し込めるようにしている。
 */
function createMockContributionsData(
  overrides?: Partial<{
    username: string;
    commitRepos: Array<{
      nameWithOwner: string;
      ownerLogin: string;
      totalCount: number;
    }>;
    prRepos: Array<{
      nameWithOwner: string;
      ownerLogin: string;
      totalCount: number;
    }>;
    reviewRepos: Array<{
      nameWithOwner: string;
      ownerLogin: string;
      totalCount: number;
    }>;
    issueRepos: Array<{
      nameWithOwner: string;
      ownerLogin: string;
      totalCount: number;
    }>;
    calendarDays: Array<{ date: string; contributionCount: number }>;
  }>
): UserContributionsData {
  const {
    username = "testuser",
    commitRepos = [],
    prRepos = [],
    reviewRepos = [],
    issueRepos = [],
    calendarDays = [],
  } = overrides || {};

  // 簡易な入力をクエリ応答相当のリポジトリエントリ構造に変換する
  const toRepoEntry = (
    r: { nameWithOwner: string; ownerLogin: string; totalCount: number }
  ) => ({
    repository: {
      nameWithOwner: r.nameWithOwner,
      owner: { login: r.ownerLogin },
      isFork: false,
    },
    contributions: { totalCount: r.totalCount },
  });

  return {
    user: {
      login: username,
      contributionsCollection: {
        totalCommitContributions: commitRepos.reduce(
          (sum, r) => sum + r.totalCount,
          0
        ),
        totalPullRequestContributions: prRepos.reduce(
          (sum, r) => sum + r.totalCount,
          0
        ),
        totalPullRequestReviewContributions: reviewRepos.reduce(
          (sum, r) => sum + r.totalCount,
          0
        ),
        totalIssueContributions: issueRepos.reduce(
          (sum, r) => sum + r.totalCount,
          0
        ),
        contributionCalendar: {
          totalContributions: calendarDays.reduce(
            (sum, d) => sum + d.contributionCount,
            0
          ),
          weeks: [{ contributionDays: calendarDays }],
        },
        commitContributionsByRepository: commitRepos.map(toRepoEntry),
        pullRequestContributionsByRepository: prRepos.map(toRepoEntry),
        pullRequestReviewContributionsByRepository:
          reviewRepos.map(toRepoEntry),
        issueContributionsByRepository: issueRepos.map(toRepoEntry),
      },
    },
  };
}

describe("parseContributionActivities", () => {
  it("should return empty array for empty data", () => {
    const data = createMockContributionsData();
    const result = parseContributionActivities(data);
    expect(result).toEqual([]);
  });

  it("should parse commit contributions by repository", () => {
    const data = createMockContributionsData({
      username: "alice",
      commitRepos: [
        { nameWithOwner: "alice/my-repo", ownerLogin: "alice", totalCount: 42 },
      ],
    });
    const result = parseContributionActivities(data, "2024-01-01");

    const repoActivities = result.filter(
      (a) => a.repositoryName === "alice/my-repo"
    );
    expect(repoActivities).toHaveLength(1);
    expect(repoActivities[0]).toEqual({
      activityDate: "2024-01-01",
      repositoryName: "alice/my-repo",
      isOwnRepo: true,
      actionType: "commit",
      count: 42,
    });
  });

  it("should correctly determine own vs other repos", () => {
    const data = createMockContributionsData({
      username: "alice",
      commitRepos: [
        { nameWithOwner: "alice/my-repo", ownerLogin: "alice", totalCount: 10 },
        {
          nameWithOwner: "bob/oss-project",
          ownerLogin: "bob",
          totalCount: 5,
        },
      ],
    });
    const result = parseContributionActivities(data, "2024-01-01");

    const ownRepo = result.find((a) => a.repositoryName === "alice/my-repo");
    const otherRepo = result.find(
      (a) => a.repositoryName === "bob/oss-project"
    );

    expect(ownRepo?.isOwnRepo).toBe(true);
    expect(otherRepo?.isOwnRepo).toBe(false);
  });

  it("should handle case-insensitive username matching for OSS判定", () => {
    const data = createMockContributionsData({
      username: "Alice",
      commitRepos: [
        { nameWithOwner: "alice/repo", ownerLogin: "alice", totalCount: 5 },
      ],
    });
    const result = parseContributionActivities(data, "2024-01-01");
    const repoActivity = result.find((a) => a.repositoryName === "alice/repo");
    expect(repoActivity?.isOwnRepo).toBe(true);
  });

  it("should parse all activity types", () => {
    const data = createMockContributionsData({
      username: "testuser",
      commitRepos: [
        {
          nameWithOwner: "testuser/repo",
          ownerLogin: "testuser",
          totalCount: 10,
        },
      ],
      prRepos: [
        {
          nameWithOwner: "testuser/repo",
          ownerLogin: "testuser",
          totalCount: 3,
        },
      ],
      reviewRepos: [
        {
          nameWithOwner: "testuser/repo",
          ownerLogin: "testuser",
          totalCount: 2,
        },
      ],
      issueRepos: [
        {
          nameWithOwner: "testuser/repo",
          ownerLogin: "testuser",
          totalCount: 1,
        },
      ],
    });

    const result = parseContributionActivities(data, "2024-01-01");
    const repoActivities = result.filter(
      (a) => a.repositoryName === "testuser/repo"
    );
    const actionTypes = repoActivities.map((a) => a.actionType).sort();
    expect(actionTypes).toEqual(["commit", "issue", "pr_created", "review"]);
  });

  it("should skip repos with zero contributions", () => {
    const data = createMockContributionsData({
      commitRepos: [
        {
          nameWithOwner: "testuser/active",
          ownerLogin: "testuser",
          totalCount: 5,
        },
        {
          nameWithOwner: "testuser/inactive",
          ownerLogin: "testuser",
          totalCount: 0,
        },
      ],
    });
    const result = parseContributionActivities(data, "2024-01-01");
    const repoNames = result
      .filter((a) => a.repositoryName !== "_daily_total")
      .map((a) => a.repositoryName);
    expect(repoNames).toContain("testuser/active");
    expect(repoNames).not.toContain("testuser/inactive");
  });

  it("should use periodStartDate instead of today for repo activities", () => {
    const data = createMockContributionsData({
      commitRepos: [
        {
          nameWithOwner: "testuser/repo",
          ownerLogin: "testuser",
          totalCount: 5,
        },
      ],
    });

    const result = parseContributionActivities(data, "2023-06-15");
    const repoActivity = result.find(
      (a) => a.repositoryName === "testuser/repo"
    );
    expect(repoActivity?.activityDate).toBe("2023-06-15");
  });

  it("should create daily records from contributionCalendar", () => {
    const data = createMockContributionsData({
      calendarDays: [
        { date: "2024-01-01", contributionCount: 3 },
        { date: "2024-01-02", contributionCount: 0 },
        { date: "2024-01-03", contributionCount: 5 },
      ],
    });

    const result = parseContributionActivities(data, "2024-01-01");
    const dailyActivities = result.filter(
      (a) => a.repositoryName === "_daily_total"
    );
    expect(dailyActivities).toHaveLength(2); // 件数が0より大きい日だけが対象
    expect(dailyActivities[0]).toEqual({
      activityDate: "2024-01-01",
      repositoryName: "_daily_total",
      isOwnRepo: true,
      actionType: "commit",
      count: 3,
    });
    expect(dailyActivities[1]).toEqual({
      activityDate: "2024-01-03",
      repositoryName: "_daily_total",
      isOwnRepo: true,
      actionType: "commit",
      count: 5,
    });
  });
});

describe("parseMergedPRActivities", () => {
  it("should return empty array for empty input", () => {
    const result = parseMergedPRActivities([]);
    expect(result).toEqual([]);
  });

  it("should parse a single merged PR", () => {
    const prs = [
      {
        mergedAt: "2024-03-15T10:30:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
    ];
    const result = parseMergedPRActivities(prs);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      activityDate: "2024-03-15",
      repositoryName: "user/repo",
      isOwnRepo: true,
      actionType: "pr_merged",
      count: 1,
    });
  });

  it("should group PRs by date and repository", () => {
    const prs = [
      {
        mergedAt: "2024-03-15T10:30:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
      {
        mergedAt: "2024-03-15T14:00:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
      {
        mergedAt: "2024-03-15T16:00:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
    ];
    const result = parseMergedPRActivities(prs);
    expect(result).toHaveLength(1);
    expect(result[0].count).toBe(3);
    expect(result[0].activityDate).toBe("2024-03-15");
  });

  it("should separate PRs from different dates", () => {
    const prs = [
      {
        mergedAt: "2024-03-15T10:30:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
      {
        mergedAt: "2024-03-16T14:00:00Z",
        repositoryName: "user/repo",
        isOwnRepo: true,
      },
    ];
    const result = parseMergedPRActivities(prs);
    expect(result).toHaveLength(2);
    const dates = result.map((r) => r.activityDate).sort();
    expect(dates).toEqual(["2024-03-15", "2024-03-16"]);
  });

  it("should separate PRs from different repositories", () => {
    const prs = [
      {
        mergedAt: "2024-03-15T10:30:00Z",
        repositoryName: "user/repo-a",
        isOwnRepo: true,
      },
      {
        mergedAt: "2024-03-15T14:00:00Z",
        repositoryName: "user/repo-b",
        isOwnRepo: true,
      },
    ];
    const result = parseMergedPRActivities(prs);
    expect(result).toHaveLength(2);
    const repos = result.map((r) => r.repositoryName).sort();
    expect(repos).toEqual(["user/repo-a", "user/repo-b"]);
  });

  it("should correctly extract date from ISO datetime string", () => {
    const prs = [
      {
        mergedAt: "2024-12-31T23:59:59Z",
        repositoryName: "user/repo",
        isOwnRepo: false,
      },
    ];
    const result = parseMergedPRActivities(prs);
    expect(result[0].activityDate).toBe("2024-12-31");
    expect(result[0].isOwnRepo).toBe(false);
  });

  it("should set actionType to pr_merged for all activities", () => {
    const prs = [
      {
        mergedAt: "2024-03-15T10:30:00Z",
        repositoryName: "user/repo-a",
        isOwnRepo: true,
      },
      {
        mergedAt: "2024-03-16T14:00:00Z",
        repositoryName: "user/repo-b",
        isOwnRepo: false,
      },
    ];
    const result = parseMergedPRActivities(prs);
    for (const activity of result) {
      expect(activity.actionType).toBe("pr_merged");
    }
  });
});

/**
 * リポジトリ別内訳エントリを簡潔に作るヘルパー。
 */
function repoEntry(
  nameWithOwner: string,
  ownerLogin: string,
  totalCount: number,
  isFork = false
): ContributionsCollection["commitContributionsByRepository"][number] {
  return {
    repository: { nameWithOwner, owner: { login: ownerLogin }, isFork },
    contributions: { totalCount },
  };
}

/**
 * 1年分の collection を簡潔に作るヘルパー。
 * 総数はリポジトリ別内訳の合計から自動算出する。
 */
function yearCollection(overrides?: {
  commitRepos?: Array<[string, string, number]>;
  prRepos?: Array<[string, string, number]>;
  reviewRepos?: Array<[string, string, number]>;
  issueRepos?: Array<[string, string, number]>;
}): ContributionsCollection {
  const {
    commitRepos = [],
    prRepos = [],
    reviewRepos = [],
    issueRepos = [],
  } = overrides || {};

  const toEntries = (
    rows: Array<[string, string, number]>
  ): ContributionsCollection["commitContributionsByRepository"] =>
    rows.map(([n, o, c]) => repoEntry(n, o, c));
  const sum = (rows: Array<[string, string, number]>) =>
    rows.reduce((acc, r) => acc + r[2], 0);

  return {
    totalCommitContributions: sum(commitRepos),
    totalPullRequestContributions: sum(prRepos),
    totalPullRequestReviewContributions: sum(reviewRepos),
    totalIssueContributions: sum(issueRepos),
    contributionCalendar: { totalContributions: 0, weeks: [] },
    commitContributionsByRepository: toEntries(commitRepos),
    pullRequestContributionsByRepository: toEntries(prRepos),
    pullRequestReviewContributionsByRepository: toEntries(reviewRepos),
    issueContributionsByRepository: toEntries(issueRepos),
  };
}

describe("buildYearRanges", () => {
  it("should create one range per year from creation year to current year", () => {
    const ranges = buildYearRanges(
      "2021-06-15T08:30:00Z",
      new Date("2024-03-10T12:00:00Z")
    );
    // 2021, 2022, 2023, 2024 の4年分
    expect(ranges.map((r) => r.year)).toEqual([2021, 2022, 2023, 2024]);
  });

  it("should use createdAt as the from of the creation year", () => {
    const ranges = buildYearRanges(
      "2021-06-15T08:30:00Z",
      new Date("2024-03-10T12:00:00Z")
    );
    // 作成年の from は createdAt そのもの（年初ではない）
    expect(ranges[0].from).toBe("2021-06-15T08:30:00.000Z");
  });

  it("should use now as the to of the current year", () => {
    const now = new Date("2024-03-10T12:00:00Z");
    const ranges = buildYearRanges("2021-06-15T08:30:00Z", now);
    const last = ranges[ranges.length - 1];
    expect(last.year).toBe(2024);
    expect(last.to).toBe(now.toISOString());
  });

  it("should use Jan 1 and Dec 31 for full middle years", () => {
    const ranges = buildYearRanges(
      "2021-06-15T08:30:00Z",
      new Date("2024-03-10T12:00:00Z")
    );
    const year2022 = ranges.find((r) => r.year === 2022)!;
    expect(year2022.from).toBe("2022-01-01T00:00:00.000Z");
    expect(year2022.to).toBe("2022-12-31T23:59:59.000Z");
  });

  it("should never span more than one year per range (GitHub API constraint)", () => {
    const ranges = buildYearRanges(
      "2015-02-01T00:00:00Z",
      new Date("2024-03-10T12:00:00Z")
    );
    // 各範囲の from→to が1年（ミリ秒）を超えないこと
    const oneYearMs = 366 * 24 * 60 * 60 * 1000; // うるう年も許容する余裕
    for (const r of ranges) {
      const span = new Date(r.to).getTime() - new Date(r.from).getTime();
      expect(span).toBeLessThanOrEqual(oneYearMs);
      expect(span).toBeGreaterThan(0);
    }
  });

  it("should handle account created in the current year (single range)", () => {
    const now = new Date("2024-03-10T12:00:00Z");
    const ranges = buildYearRanges("2024-01-20T00:00:00Z", now);
    expect(ranges).toHaveLength(1);
    expect(ranges[0].from).toBe("2024-01-20T00:00:00.000Z");
    expect(ranges[0].to).toBe(now.toISOString());
  });
});

describe("mergeRepoEntries", () => {
  it("should return empty array for empty input", () => {
    expect(mergeRepoEntries([])).toEqual([]);
    expect(mergeRepoEntries([[], []])).toEqual([]);
  });

  it("should sum counts for the same repository across years", () => {
    const merged = mergeRepoEntries([
      [repoEntry("alice/repo", "alice", 10)],
      [repoEntry("alice/repo", "alice", 25)],
      [repoEntry("alice/repo", "alice", 5)],
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].repository.nameWithOwner).toBe("alice/repo");
    expect(merged[0].contributions.totalCount).toBe(40);
  });

  it("should keep separate repositories distinct", () => {
    const merged = mergeRepoEntries([
      [repoEntry("alice/a", "alice", 10), repoEntry("bob/b", "bob", 3)],
      [repoEntry("alice/a", "alice", 7)],
    ]);
    const byName = Object.fromEntries(
      merged.map((m) => [m.repository.nameWithOwner, m.contributions.totalCount])
    );
    expect(byName["alice/a"]).toBe(17);
    expect(byName["bob/b"]).toBe(3);
  });

  it("should preserve owner and isFork per repository", () => {
    const merged = mergeRepoEntries([
      [repoEntry("bob/oss", "bob", 4, true)],
      [repoEntry("bob/oss", "bob", 6, true)],
    ]);
    expect(merged[0].repository.owner.login).toBe("bob");
    expect(merged[0].repository.isFork).toBe(true);
    expect(merged[0].contributions.totalCount).toBe(10);
  });

  it("should not mutate the input entries", () => {
    const input = [repoEntry("alice/repo", "alice", 10)];
    mergeRepoEntries([input, [repoEntry("alice/repo", "alice", 5)]]);
    // 元の入力エントリの件数は変わっていないこと
    expect(input[0].contributions.totalCount).toBe(10);
  });
});

describe("aggregateYearCollections", () => {
  const emptyCalendar: ContributionsCollection["contributionCalendar"] = {
    totalContributions: 0,
    weeks: [],
  };

  it("should sum totals across all years", () => {
    const collections = [
      yearCollection({
        commitRepos: [["alice/repo", "alice", 10]],
        prRepos: [["alice/repo", "alice", 2]],
      }),
      yearCollection({
        commitRepos: [["alice/repo", "alice", 30]],
        prRepos: [["alice/repo", "alice", 5]],
        issueRepos: [["alice/repo", "alice", 4]],
      }),
    ];
    const result = aggregateYearCollections(collections, emptyCalendar);
    expect(result.totalCommitContributions).toBe(40);
    expect(result.totalPullRequestContributions).toBe(7);
    expect(result.totalIssueContributions).toBe(4);
    expect(result.totalPullRequestReviewContributions).toBe(0);
  });

  it("should merge repository breakdowns across years", () => {
    const collections = [
      yearCollection({ commitRepos: [["alice/a", "alice", 10]] }),
      yearCollection({
        commitRepos: [
          ["alice/a", "alice", 20],
          ["bob/b", "bob", 5],
        ],
      }),
    ];
    const result = aggregateYearCollections(collections, emptyCalendar);
    const byName = Object.fromEntries(
      result.commitContributionsByRepository.map((e) => [
        e.repository.nameWithOwner,
        e.contributions.totalCount,
      ])
    );
    expect(byName["alice/a"]).toBe(30);
    expect(byName["bob/b"]).toBe(5);
  });

  it("should use the provided recent calendar (not aggregate calendars)", () => {
    const recentCalendar: ContributionsCollection["contributionCalendar"] = {
      totalContributions: 123,
      weeks: [
        { contributionDays: [{ date: "2024-01-01", contributionCount: 3 }] },
      ],
    };
    const result = aggregateYearCollections(
      [yearCollection({ commitRepos: [["alice/a", "alice", 1]] })],
      recentCalendar
    );
    // 草カレンダーは直近1年のものがそのまま使われること
    expect(result.contributionCalendar).toBe(recentCalendar);
    expect(result.contributionCalendar.totalContributions).toBe(123);
  });

  it("should produce a collection consumable by parseContributionActivities", () => {
    // 全期間合算 → 活動レコード化までの一気通貫を検証する
    const collections = [
      yearCollection({ commitRepos: [["alice/a", "alice", 10]] }),
      yearCollection({ commitRepos: [["alice/a", "alice", 15]] }),
    ];
    const aggregated = aggregateYearCollections(collections, {
      totalContributions: 0,
      weeks: [],
    });
    const data: UserContributionsData = {
      user: { login: "alice", contributionsCollection: aggregated },
    };
    const activities = parseContributionActivities(data, "2021-06-15");
    const repoCommit = activities.find(
      (a) => a.repositoryName === "alice/a" && a.actionType === "commit"
    );
    // 2年分（10 + 15）が合算されていること
    expect(repoCommit?.count).toBe(25);
    expect(repoCommit?.activityDate).toBe("2021-06-15");
    expect(repoCommit?.isOwnRepo).toBe(true);
  });

  it("should handle empty collections", () => {
    const result = aggregateYearCollections([], emptyCalendar);
    expect(result.totalCommitContributions).toBe(0);
    expect(result.commitContributionsByRepository).toEqual([]);
  });
});

/**
 * 指定の日次データだけを持つ collection を作るヘルパー（mergeYearCalendars 用）。
 */
function calendarCollection(
  days: Array<{ date: string; contributionCount: number }>
): ContributionsCollection {
  return {
    totalCommitContributions: 0,
    totalPullRequestContributions: 0,
    totalPullRequestReviewContributions: 0,
    totalIssueContributions: 0,
    contributionCalendar: {
      totalContributions: days.reduce((s, d) => s + d.contributionCount, 0),
      weeks: [{ contributionDays: days }],
    },
    commitContributionsByRepository: [],
    pullRequestContributionsByRepository: [],
    pullRequestReviewContributionsByRepository: [],
    issueContributionsByRepository: [],
  };
}

describe("mergeYearCalendars", () => {
  it("should return an empty calendar for empty collections", () => {
    const result = mergeYearCalendars([]);
    expect(result.totalContributions).toBe(0);
    expect(result.weeks[0].contributionDays).toEqual([]);
  });

  it("should merge daily data across multiple years", () => {
    // 2年分の日次データを1つにまとめる
    const result = mergeYearCalendars([
      calendarCollection([
        { date: "2022-12-30", contributionCount: 2 },
        { date: "2022-12-31", contributionCount: 5 },
      ]),
      calendarCollection([
        { date: "2023-01-01", contributionCount: 3 },
        { date: "2023-01-02", contributionCount: 1 },
      ]),
    ]);

    const days = result.weeks[0].contributionDays;
    expect(days).toHaveLength(4);
    // 日付昇順に並んでいること
    expect(days.map((d) => d.date)).toEqual([
      "2022-12-30",
      "2022-12-31",
      "2023-01-01",
      "2023-01-02",
    ]);
    expect(result.totalContributions).toBe(11);
  });

  it("should deduplicate overlapping dates across year boundaries", () => {
    // 年範囲の境界で同じ日付が重複しても1件にまとめる
    const result = mergeYearCalendars([
      calendarCollection([{ date: "2023-12-31", contributionCount: 4 }]),
      calendarCollection([{ date: "2023-12-31", contributionCount: 4 }]),
    ]);
    const days = result.weeks[0].contributionDays;
    expect(days).toHaveLength(1);
    expect(days[0]).toEqual({ date: "2023-12-31", contributionCount: 4 });
  });

  it("should produce a calendar consumable by parseContributionActivities", () => {
    // 全年分カレンダー → 日次レコード化までの一気通貫を検証する
    const calendar = mergeYearCalendars([
      calendarCollection([{ date: "2021-05-01", contributionCount: 7 }]),
      calendarCollection([{ date: "2022-05-01", contributionCount: 9 }]),
    ]);
    const collection = aggregateYearCollections([], calendar);
    const activities = parseContributionActivities(
      { user: { login: "alice", contributionsCollection: collection } },
      "2021-01-01"
    );
    const daily = activities
      .filter((a) => a.repositoryName === "_daily_total")
      .map((a) => ({ date: a.activityDate, count: a.count }));
    expect(daily).toEqual([
      { date: "2021-05-01", count: 7 },
      { date: "2022-05-01", count: 9 },
    ]);
  });

  it("should skip collections without a calendar", () => {
    const noCalendar = {
      ...calendarCollection([]),
      contributionCalendar:
        undefined as unknown as ContributionsCollection["contributionCalendar"],
    };
    const result = mergeYearCalendars([
      noCalendar,
      calendarCollection([{ date: "2024-01-01", contributionCount: 2 }]),
    ]);
    expect(result.weeks[0].contributionDays).toHaveLength(1);
  });
});
