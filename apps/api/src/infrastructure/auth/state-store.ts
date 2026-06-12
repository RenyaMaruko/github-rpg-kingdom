/**
 * OAuth の state パラメータをインメモリで管理するストア。
 * OAuth フロー中の CSRF 対策に使う。
 *
 * 各 state トークンには TTL（有効期限）があり、超過すると失効する。
 * 本番環境では Redis や DB ベースのストアに置き換えるべき。
 */

const STATE_TTL_MS = 10 * 60 * 1000; // 10分

interface StateEntry {
  createdAt: number;
}

const stateStore = new Map<string, StateEntry>();

/**
 * 後で検証するために OAuth の state トークンを保存する。
 */
export function saveOAuthState(state: string): void {
  // 保存のたびに期限切れエントリを掃除してメモリリークを防ぐ
  cleanupExpiredStates();
  stateStore.set(state, { createdAt: Date.now() });
}

/**
 * OAuth の state トークンを検証し、同時に消費（削除）する。
 * 有効かつ未失効なら true を返す。
 * 検証後はトークンを削除し、使い捨て（single-use）とする。
 */
export function verifyAndConsumeOAuthState(state: string): boolean {
  const entry = stateStore.get(state);
  if (!entry) {
    return false;
  }

  // 使い捨てトークンなので検証前にまず削除する
  stateStore.delete(state);

  // 失効していないかチェック
  const elapsed = Date.now() - entry.createdAt;
  if (elapsed > STATE_TTL_MS) {
    return false;
  }

  return true;
}

/**
 * ストアから期限切れの state エントリを削除する。
 */
function cleanupExpiredStates(): void {
  const now = Date.now();
  // 全エントリを走査し、TTL を超えたものを削除
  for (const [key, entry] of stateStore.entries()) {
    if (now - entry.createdAt > STATE_TTL_MS) {
      stateStore.delete(key);
    }
  }
}
