// localStorage に認証トークンを保存する際のキー
const TOKEN_KEY = "auth_token";

// 保存済みの認証トークンを取得する（無ければ null）
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

// 認証トークンを保存する
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

// 認証トークンを削除する（ログアウトや401時に使用）
export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// トークンの有無でログイン済みかどうかを判定する
export function isAuthenticated(): boolean {
  return getToken() !== null;
}
