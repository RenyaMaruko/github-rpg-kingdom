import { describe, it, expect } from "vitest";
import { parseUserEvents } from "./github.events";
import type { GitHubEvent } from "./github.types";
import { EXP_TABLE } from "@github-rpg/shared";

/**
 * テスト用に GitHubEvent のモックを1件作るヘルパー。
 * type と payload を差し込めるようにしている。
 */
function makeEvent(overrides: Partial<GitHubEvent>): GitHubEvent {
  return {
    id: "1",
    type: "PushEvent",
    created_at: "2026-06-10T12:00:00Z",
    repo: { name: "octocat/hello-world" },
    payload: {},
    ...overrides,
  };
}

describe("parseUserEvents", () => {
  it("PushEvent をブランチ名付きの表示文に変換する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "100",
        type: "PushEvent",
        repo: { name: "octocat/repo" },
        payload: { ref: "refs/heads/develop" },
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      githubEventId: "100",
      actionType: "push",
      repositoryName: "octocat/repo",
      title: "octocat/repo の develop にプッシュ",
      exp: EXP_TABLE.commit,
      occurredAt: "2026-06-10T12:00:00Z",
    });
  });

  it("private リポジトリの PushEvent（commits が空）でも捨てずに表示する", () => {
    // private リポジトリでは payload.commits / size が空になるが、
    // ref とリポジトリ・日時だけで必ず表示できることを確認する
    const result = parseUserEvents([
      makeEvent({
        id: "200",
        type: "PushEvent",
        repo: { name: "me/private-repo" },
        // commits や size は付与しない（private を再現）
        payload: { ref: "refs/heads/main" },
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].actionType).toBe("push");
    expect(result[0].title).toBe("me/private-repo の main にプッシュ");
    expect(result[0].exp).toBe(EXP_TABLE.commit);
  });

  it("PullRequestEvent の opened を PR作成として変換する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "300",
        type: "PullRequestEvent",
        payload: {
          action: "opened",
          pull_request: { title: "Add login" },
        },
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      actionType: "pr_created",
      title: "PRを作成: Add login",
      exp: EXP_TABLE.pr_created,
    });
  });

  it("PullRequestEvent の closed かつ merged=true を PRマージとして変換する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "301",
        type: "PullRequestEvent",
        payload: {
          action: "closed",
          pull_request: { title: "Fix bug", merged: true },
        },
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      actionType: "pr_merged",
      title: "PRをマージ: Fix bug",
      exp: EXP_TABLE.pr_merged,
    });
  });

  it("PullRequestEvent の closed かつ未マージは除外する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "302",
        type: "PullRequestEvent",
        payload: {
          action: "closed",
          pull_request: { title: "Rejected PR", merged: false },
        },
      }),
    ]);

    expect(result).toHaveLength(0);
  });

  it("IssuesEvent の opened / closed をそれぞれ変換する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "400",
        type: "IssuesEvent",
        payload: { action: "opened", issue: { title: "Bug report" } },
      }),
      makeEvent({
        id: "401",
        type: "IssuesEvent",
        payload: { action: "closed", issue: { title: "Done task" } },
      }),
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      actionType: "issue_opened",
      title: "Issueを作成: Bug report",
      exp: EXP_TABLE.issue,
    });
    expect(result[1]).toMatchObject({
      actionType: "issue_closed",
      title: "Issueを解決: Done task",
      exp: EXP_TABLE.issue,
    });
  });

  it("PullRequestReviewEvent をレビューとして変換する", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "500",
        type: "PullRequestReviewEvent",
        payload: { pull_request: { title: "Refactor module" } },
      }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      actionType: "review",
      title: "レビュー: Refactor module",
      exp: EXP_TABLE.review,
    });
  });

  it("CreateEvent の branch / tag / repository を変換し、EXP は 0 にする", () => {
    const result = parseUserEvents([
      makeEvent({
        id: "600",
        type: "CreateEvent",
        payload: { ref_type: "branch", ref: "feature/x" },
      }),
      makeEvent({
        id: "601",
        type: "CreateEvent",
        payload: { ref_type: "tag", ref: "v1.0.0" },
      }),
      makeEvent({
        id: "602",
        type: "CreateEvent",
        payload: { ref_type: "repository" },
      }),
    ]);

    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({
      actionType: "create",
      title: "feature/xブランチを作成",
      exp: 0,
    });
    expect(result[1]).toMatchObject({
      title: "v1.0.0タグを作成",
      exp: 0,
    });
    expect(result[2]).toMatchObject({
      title: "リポジトリを作成",
      exp: 0,
    });
  });

  it("対象外イベント（WatchEvent / ForkEvent / DeleteEvent）は除外する", () => {
    const result = parseUserEvents([
      makeEvent({ id: "700", type: "WatchEvent", payload: {} }),
      makeEvent({ id: "701", type: "ForkEvent", payload: {} }),
      makeEvent({ id: "702", type: "DeleteEvent", payload: {} }),
    ]);

    expect(result).toHaveLength(0);
  });

  it("複数種別が混在しても、対象だけを順序を保って抽出する", () => {
    const result = parseUserEvents([
      makeEvent({ id: "1", type: "WatchEvent", payload: {} }),
      makeEvent({
        id: "2",
        type: "PushEvent",
        repo: { name: "a/b" },
        payload: { ref: "refs/heads/main" },
      }),
      makeEvent({ id: "3", type: "ForkEvent", payload: {} }),
      makeEvent({
        id: "4",
        type: "IssuesEvent",
        payload: { action: "opened", issue: { title: "T" } },
      }),
    ]);

    expect(result.map((r) => r.githubEventId)).toEqual(["2", "4"]);
  });
});
