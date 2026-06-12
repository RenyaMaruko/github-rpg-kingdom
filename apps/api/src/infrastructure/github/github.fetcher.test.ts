import { describe, it, expect } from "vitest";
import {
  parseContributionActivities,
  parseMergedPRActivities,
} from "./github.fetcher";
import type { UserContributionsData } from "./github.types";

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
