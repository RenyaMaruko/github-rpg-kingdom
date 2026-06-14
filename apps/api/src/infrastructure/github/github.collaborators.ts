/**
 * 協働メンバー（collaborator）取得のインフラ層。
 *
 * 「村の人口」は、自分が関わった（owner / collaborator / organization_member）
 * 全リポジトリに参加しているメンバーのユニーク数で表す。コミット実績は問わない。
 * 自分自身も必ず含める。
 *
 * 取得の流れ:
 * 1. REST `/user/repos` で対象リポジトリを全件列挙する（全年代）
 * 2. GraphQL のエイリアスでリポジトリをバッチ化し、collaborators をまとめて取得する
 * 3. 全 collaborator の login を集約し、ユニークな集合の人数を人口とする
 */

import { graphqlQuery } from "./github.client";

const GITHUB_API_BASE = "https://api.github.com";

// GraphQL の複雑度制限を避けるため、1リクエストあたりのリポジトリ数（バッチサイズ）を抑える。
// 基本は 50。エラー時は半分に落としてフォールバックする。
const DEFAULT_BATCH_SIZE = 50;

// 1リポジトリあたり取得する collaborator の上限。
// 100人超のリポジトリは100人で打ち切る（MVP割り切り。totalCount は保持しておく）。
const COLLABORATORS_PER_REPO = 100;

// REST のリポジトリ列挙でページングする上限ページ数（暴走防止の安全弁）。
const MAX_REPO_PAGES = 20;

// 列挙対象リポジトリの1件分（owner / name）。
interface RepoRef {
  owner: string;
  name: string;
}

// GraphQL の repository ノード（1リポジトリ分）の形。
// repository の下に collaborators 接続がぶら下がる構造になっている。
interface RepositoryNode {
  collaborators: {
    totalCount: number;
    nodes: Array<{ login: string } | null> | null;
  } | null;
}

/**
 * REST `/user/repos` をページングして、自分が関わる全リポジトリを列挙する。
 *
 * affiliation=owner,collaborator,organization_member を指定することで、
 * 「自分が owner / collaborator / organization_member のリポジトリ」を全件取得する。
 */
async function listAffiliatedRepositories(
  accessToken: string
): Promise<RepoRef[]> {
  const repos: RepoRef[] = [];

  // 100件ずつページングして全件取得する
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const url =
      `${GITHUB_API_BASE}/user/repos` +
      `?affiliation=owner,collaborator,organization_member` +
      `&per_page=100&page=${page}`;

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
        `GitHub repos API error: ${response.status} ${response.statusText} - ${text}`
      );
    }

    const pageRepos = (await response.json()) as Array<{
      name: string;
      owner: { login: string };
    }>;

    // owner / name だけを取り出して蓄積する
    for (const repo of pageRepos) {
      if (repo?.name && repo.owner?.login) {
        repos.push({ owner: repo.owner.login, name: repo.name });
      }
    }

    // 100件未満なら最終ページなので終了する
    if (pageRepos.length < 100) {
      break;
    }
  }

  return repos;
}

/**
 * リポジトリ配列を指定サイズのバッチに分割する。
 */
function chunkRepos(repos: RepoRef[], size: number): RepoRef[][] {
  const chunks: RepoRef[][] = [];
  for (let i = 0; i < repos.length; i += size) {
    chunks.push(repos.slice(i, i + size));
  }
  return chunks;
}

/**
 * リポジトリのバッチから、エイリアス付きの collaborators 取得用 GraphQL クエリを組み立てる。
 *
 * 生成されるクエリの形:
 *   {
 *     r0: repository(owner:"x", name:"a"){ collaborators(first:100){ totalCount nodes{ login } } }
 *     r1: ...
 *   }
 *
 * owner / name はリポジトリ名に特殊文字が含まれても安全なよう JSON.stringify でエスケープする。
 */
function buildCollaboratorsQuery(batch: RepoRef[]): string {
  const fields = batch.map((repo, index) => {
    const owner = JSON.stringify(repo.owner);
    const name = JSON.stringify(repo.name);
    return (
      `r${index}: repository(owner: ${owner}, name: ${name}) { ` +
      `collaborators(first: ${COLLABORATORS_PER_REPO}) { totalCount nodes { login } } }`
    );
  });

  return `{ ${fields.join("\n")} }`;
}

/**
 * 1バッチ分の collaborators を取得し、login を集合に追加する。
 *
 * バッチ単位での GraphQL エラー（複雑度制限など）は呼び出し元でフォールバックさせるため、
 * ここでは例外をそのまま投げる。
 * 一部リポジトリの権限不足などで null が返ることがあるため、各エイリアスは安全に読む。
 */
async function collectCollaboratorsForBatch(
  accessToken: string,
  batch: RepoRef[],
  logins: Set<string>
): Promise<void> {
  const query = buildCollaboratorsQuery(batch);

  // エイリアス名（r0, r1, ...）をキーに repository ノードを受け取る
  const data = await graphqlQuery<Record<string, RepositoryNode | null>>(
    accessToken,
    query
  );

  // 各リポジトリ（エイリアス）の collaborators から login を集める。
  // データ構造は data["rN"].collaborators.nodes[].login。
  for (let index = 0; index < batch.length; index++) {
    const repo = data[`r${index}`];
    const nodes = repo?.collaborators?.nodes;
    if (!nodes) {
      continue;
    }
    for (const node of nodes) {
      if (node?.login) {
        logins.add(node.login.toLowerCase());
      }
    }
  }
}

/**
 * バッチを GraphQL で取得する。複雑度制限などで失敗した場合は、
 * バッチサイズを半分に分割して再帰的にリトライするフォールバックを行う。
 *
 * 過度に複雑にしないため、分割は「半分ずつ」のシンプルな方式とし、
 * バッチが1件まで小さくなっても失敗する場合はそのバッチを諦める（人口取得全体は止めない）。
 */
async function collectWithFallback(
  accessToken: string,
  batch: RepoRef[],
  logins: Set<string>
): Promise<void> {
  try {
    await collectCollaboratorsForBatch(accessToken, batch, logins);
  } catch (err) {
    // 1件でも失敗するならそのリポジトリは諦める（権限不足等。全体は止めない）
    if (batch.length <= 1) {
      console.error(
        `Collaborators fetch failed for ${batch[0]?.owner}/${batch[0]?.name} (skipped):`,
        err
      );
      return;
    }

    // バッチを半分に割って、それぞれ再試行する
    const mid = Math.ceil(batch.length / 2);
    await collectWithFallback(accessToken, batch.slice(0, mid), logins);
    await collectWithFallback(accessToken, batch.slice(mid), logins);
  }
}

/**
 * 協働メンバー（collaborator）のユニーク数を「村の人口」として取得する。
 *
 * 自分が関わる全リポジトリの collaborators を集約し、ユニークな login の数を返す。
 * 自分自身（username）も必ず含める。
 *
 * 失敗時でも安全側に倒せるよう、人口は最低 1（自分）を保証する。
 */
export async function fetchCollaboratorPopulation(
  accessToken: string,
  username: string
): Promise<number> {
  // login の集合。大文字小文字を無視して重複を排除するため小文字で揃える
  const logins = new Set<string>();

  // 自分自身は必ず含める
  logins.add(username.toLowerCase());

  // 1. 対象リポジトリを全件列挙する
  const repos = await listAffiliatedRepositories(accessToken);

  // リポジトリが無ければ自分のみ（人口1）
  if (repos.length === 0) {
    return logins.size;
  }

  // 2. バッチに分けて collaborators を取得・集約する
  const batches = chunkRepos(repos, DEFAULT_BATCH_SIZE);
  for (const batch of batches) {
    await collectWithFallback(accessToken, batch, logins);
  }

  // 3. ユニークな login の数が人口（最低でも自分1人）
  return logins.size;
}
