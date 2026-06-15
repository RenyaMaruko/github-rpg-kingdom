/**
 * 協働メンバー（collaborator）取得のインフラ層。
 *
 * 「村の人口」は、自分が関わった（owner / collaborator / organization_member）
 * 全リポジトリに参加しているメンバーのユニーク数で表す。コミット実績は問わない。
 * 自分自身も必ず含める。
 *
 * 人口（人数）に加えて、住人一覧表示のために各メンバーの login と avatarUrl も集約する。
 * GitHub へのリクエスト数は変えず、既存の collaborators クエリの nodes に avatarUrl を足すだけ。
 *
 * 取得の流れ:
 * 1. REST `/user/repos` で対象リポジトリを全件列挙する（全年代）
 * 2. GraphQL のエイリアスでリポジトリをバッチ化し、collaborators をまとめて取得する
 * 3. 全 collaborator の login / avatarUrl を集約し、ユニークな集合の人数を人口とする
 */

import { graphqlQuery } from "./github.client";

// 住人1人分（GitHub ユーザー名とアバターURL）。
export interface CollaboratorMember {
  login: string;
  avatarUrl: string;
}

// 協働メンバー取得の結果。人口（ユニーク人数）と住人リストをまとめて返す。
export interface CollaboratorResult {
  population: number;
  members: CollaboratorMember[];
}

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
    nodes: Array<{ login: string; avatarUrl?: string | null } | null> | null;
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
 *     r0: repository(owner:"x", name:"a"){ collaborators(first:100){ totalCount nodes{ login avatarUrl } } }
 *     r1: ...
 *   }
 *
 * owner / name はリポジトリ名に特殊文字が含まれても安全なよう JSON.stringify でエスケープする。
 * nodes に avatarUrl を加えても1リクエストあたりの取得対象は同じで、リクエスト数は増えない。
 */
function buildCollaboratorsQuery(batch: RepoRef[]): string {
  const fields = batch.map((repo, index) => {
    const owner = JSON.stringify(repo.owner);
    const name = JSON.stringify(repo.name);
    return (
      `r${index}: repository(owner: ${owner}, name: ${name}) { ` +
      `collaborators(first: ${COLLABORATORS_PER_REPO}) { totalCount nodes { login avatarUrl } } }`
    );
  });

  return `{ ${fields.join("\n")} }`;
}

/**
 * 1バッチ分の collaborators を取得し、login をキーに住人を Map へ追加する。
 *
 * バッチ単位での GraphQL エラー（複雑度制限など）は呼び出し元でフォールバックさせるため、
 * ここでは例外をそのまま投げる。
 * 一部リポジトリの権限不足などで null が返ることがあるため、各エイリアスは安全に読む。
 * login（小文字）をキーにユニーク化し、avatarUrl もあわせて保持する。
 */
async function collectCollaboratorsForBatch(
  accessToken: string,
  batch: RepoRef[],
  members: Map<string, CollaboratorMember>
): Promise<void> {
  const query = buildCollaboratorsQuery(batch);

  // エイリアス名（r0, r1, ...）をキーに repository ノードを受け取る
  const data = await graphqlQuery<Record<string, RepositoryNode | null>>(
    accessToken,
    query
  );

  // 各リポジトリ（エイリアス）の collaborators から login / avatarUrl を集める。
  // データ構造は data["rN"].collaborators.nodes[]{ login, avatarUrl }。
  for (let index = 0; index < batch.length; index++) {
    const repo = data[`r${index}`];
    const nodes = repo?.collaborators?.nodes;
    if (!nodes) {
      continue;
    }
    for (const node of nodes) {
      if (node?.login) {
        const key = node.login.toLowerCase();
        // 同一 login は1人として扱う。表示名は元の大文字小文字を尊重する
        if (!members.has(key)) {
          members.set(key, {
            login: node.login,
            avatarUrl: node.avatarUrl ?? "",
          });
        } else {
          // 既出でも avatarUrl が未取得なら埋める（取りこぼし対策）
          const existing = members.get(key)!;
          if (!existing.avatarUrl && node.avatarUrl) {
            existing.avatarUrl = node.avatarUrl;
          }
        }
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
  members: Map<string, CollaboratorMember>
): Promise<void> {
  try {
    await collectCollaboratorsForBatch(accessToken, batch, members);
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
    await collectWithFallback(accessToken, batch.slice(0, mid), members);
    await collectWithFallback(accessToken, batch.slice(mid), members);
  }
}

/**
 * 協働メンバー（collaborator）を「村の住人」として取得する。
 *
 * 自分が関わる全リポジトリの collaborators を集約し、ユニークな login の集合を返す。
 * 各メンバーの avatarUrl も同時に取得する（住人一覧表示用）。
 * 自分自身（username / selfAvatarUrl）も必ず含める。
 *
 * 戻り値は人口（ユニーク人数）と住人リストの両方。
 * 失敗時でも安全側に倒せるよう、人口は最低 1（自分）を保証する。
 *
 * @param selfAvatarUrl 自分のアバターURL（JWT 由来の既知の値）。GitHub への追加取得はしない。
 */
export async function fetchCollaboratorMembers(
  accessToken: string,
  username: string,
  selfAvatarUrl: string
): Promise<CollaboratorResult> {
  // login（小文字）をキーに住人をユニーク化する Map
  const members = new Map<string, CollaboratorMember>();

  // 自分自身は必ず含める（人口の定義と一致させる）
  members.set(username.toLowerCase(), {
    login: username,
    avatarUrl: selfAvatarUrl,
  });

  // 1. 対象リポジトリを全件列挙する
  const repos = await listAffiliatedRepositories(accessToken);

  // リポジトリがあればバッチに分けて collaborators を取得・集約する
  if (repos.length > 0) {
    const batches = chunkRepos(repos, DEFAULT_BATCH_SIZE);
    for (const batch of batches) {
      await collectWithFallback(accessToken, batch, members);
    }
  }

  // 自分のアバターは GraphQL 側で上書きされていることがあるが、
  // 既知の selfAvatarUrl を優先して確実に埋めておく
  const selfKey = username.toLowerCase();
  const self = members.get(selfKey);
  if (self && selfAvatarUrl) {
    self.avatarUrl = selfAvatarUrl;
  }

  // 3. ユニークな login の数が人口（最低でも自分1人）
  return {
    population: members.size,
    members: Array.from(members.values()),
  };
}

/**
 * 協働メンバー（collaborator）のユニーク数を「村の人口」として取得する。
 *
 * 後方互換のために残している薄いラッパー。内部は fetchCollaboratorMembers に委譲し、
 * 人口（人数）だけを返す。自分のアバターは人口計算に不要なため空文字で渡す。
 */
export async function fetchCollaboratorPopulation(
  accessToken: string,
  username: string
): Promise<number> {
  const result = await fetchCollaboratorMembers(accessToken, username, "");
  return result.population;
}
