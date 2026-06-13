import { EXP_TABLE } from "@github-rpg/shared";
import type { GitHubEvent, ParsedEvent } from "./github.types";

const GITHUB_API_BASE = "https://api.github.com";

/**
 * GitHub Events API（REST）から、ユーザーの直近イベントを1リクエストだけ取得する。
 *
 * 前回の失敗の教訓:
 * - PushEvent の commits 配列・size は private リポジトリでは空になる（GitHub 仕様で回避不可）。
 *   そのため commit メッセージ・件数には依存しない。
 * - 追加 API（commits エンドポイント等）は叩かず、この1リクエスト（per_page=30）で
 *   取れる情報だけを使う。ページングもしない。
 */
export async function fetchUserEvents(
  accessToken: string,
  username: string
): Promise<GitHubEvent[]> {
  // /users/{username}/events を per_page=30 で1ページだけ取得する
  const url = `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/events?per_page=30`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "GitHub-RPG-Kingdom",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  // HTTP レベルの失敗（4xx/5xx）はレスポンス本文を添えて例外にする
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `GitHub Events API error: ${response.status} ${response.statusText} - ${text}`
    );
  }

  return (await response.json()) as GitHubEvent[];
}

/**
 * "refs/heads/develop" のような ref 文字列から、ブランチ名（"develop"）だけを取り出す。
 * 期待した形式でなければ元の文字列をそのまま返す。
 */
function extractBranchName(ref: string | undefined): string {
  if (!ref) return "";
  return ref.replace(/^refs\/heads\//, "");
}

/**
 * GitHub Events API のレスポンスを、表示用の「最近の活動」レコードに変換する純粋関数。
 *
 * 設計方針（前回の失敗の教訓を反映）:
 * - commits 詳細（メッセージ・件数）には一切依存しない。
 * - PushEvent は commits が空でも必ず表示する（捨てない）。リポジトリ + ブランチ + 日時だけで表示。
 * - 対象外イベント（WatchEvent / ForkEvent / DeleteEvent 等）は除外する。
 * - EXP はイベント種別ごとの固定値。EXP_TABLE を使い、push は commit(=10) を流用、
 *   CreateEvent は EXP なし（0）。
 *
 * 単体テスト用に純粋関数として export している。
 */
export function parseUserEvents(events: GitHubEvent[]): ParsedEvent[] {
  const parsed: ParsedEvent[] = [];

  for (const event of events) {
    const repo = event.repo?.name ?? "";
    const occurredAt = event.created_at;
    const githubEventId = event.id;
    const payload = event.payload ?? {};

    switch (event.type) {
      // プッシュ: commits 詳細は使わず、リポジトリ + ブランチ + 日時だけで表示する。
      // private リポジトリで commits が空でも、ここで必ず1件として記録する（捨てない）。
      case "PushEvent": {
        const branch = extractBranchName(payload.ref);
        const title = branch
          ? `${repo} の ${branch} にプッシュ`
          : `${repo} にプッシュ`;
        parsed.push({
          githubEventId,
          actionType: "push",
          repositoryName: repo,
          title,
          // プッシュ1回 = commit の固定EXP(=10)
          exp: EXP_TABLE.commit,
          occurredAt,
        });
        break;
      }

      // PR: 作成（opened）とマージ（closed かつ merged=true）のみを対象にする。
      // PR タイトルは payload から取得できるので表示に使う。
      case "PullRequestEvent": {
        const prTitle = payload.pull_request?.title ?? "";
        if (payload.action === "opened") {
          parsed.push({
            githubEventId,
            actionType: "pr_created",
            repositoryName: repo,
            title: `PRを作成: ${prTitle}`,
            exp: EXP_TABLE.pr_created,
            occurredAt,
          });
        } else if (
          payload.action === "closed" &&
          payload.pull_request?.merged === true
        ) {
          parsed.push({
            githubEventId,
            actionType: "pr_merged",
            repositoryName: repo,
            title: `PRをマージ: ${prTitle}`,
            exp: EXP_TABLE.pr_merged,
            occurredAt,
          });
        }
        // それ以外（closed かつ未マージ等）は除外
        break;
      }

      // Issue: 作成（opened）と解決（closed）のみを対象にする。
      case "IssuesEvent": {
        const issueTitle = payload.issue?.title ?? "";
        if (payload.action === "opened") {
          parsed.push({
            githubEventId,
            actionType: "issue_opened",
            repositoryName: repo,
            title: `Issueを作成: ${issueTitle}`,
            exp: EXP_TABLE.issue,
            occurredAt,
          });
        } else if (payload.action === "closed") {
          parsed.push({
            githubEventId,
            actionType: "issue_closed",
            repositoryName: repo,
            title: `Issueを解決: ${issueTitle}`,
            exp: EXP_TABLE.issue,
            occurredAt,
          });
        }
        break;
      }

      // PR レビュー: 対象 PR のタイトルとともに記録する。
      case "PullRequestReviewEvent": {
        const prTitle = payload.pull_request?.title ?? "";
        parsed.push({
          githubEventId,
          actionType: "review",
          repositoryName: repo,
          title: `レビュー: ${prTitle}`,
          exp: EXP_TABLE.review,
          occurredAt,
        });
        break;
      }

      // 作成: ブランチ / タグ / リポジトリの作成を記録する。EXP は付与しない（0）。
      case "CreateEvent": {
        let title: string;
        if (payload.ref_type === "branch") {
          title = `${payload.ref ?? ""}ブランチを作成`;
        } else if (payload.ref_type === "tag") {
          title = `${payload.ref ?? ""}タグを作成`;
        } else if (payload.ref_type === "repository") {
          title = "リポジトリを作成";
        } else {
          // 想定外の ref_type は除外
          break;
        }
        parsed.push({
          githubEventId,
          actionType: "create",
          repositoryName: repo,
          title,
          exp: 0,
          occurredAt,
        });
        break;
      }

      // 上記以外（WatchEvent / ForkEvent / DeleteEvent 等）は除外する
      default:
        break;
    }
  }

  return parsed;
}
