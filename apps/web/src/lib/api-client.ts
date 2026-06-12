import { hc } from "hono/client";
import type { AppType } from "@github-rpg/api";
import { getToken, removeToken } from "./auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

/**
 * Authorization ヘッダーの付与と 401 応答の処理を行うカスタム fetch。
 * 401 を受け取ったらトークンを破棄してログイン画面へ飛ばす。
 */
const authFetch: typeof globalThis.fetch = async (input, init) => {
  const token = getToken();

  // トークンがあれば Authorization ヘッダーを付与する
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await globalThis.fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  // 401 の場合はトークンを破棄してログインへ
  if (response.status === 401) {
    removeToken();
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  return response;
};

/**
 * 型安全な Hono RPC クライアント。
 * 使い方: const res = await client.auth.me.$get();
 */
export const client = hc<AppType>(API_URL, {
  fetch: authFetch,
});

/**
 * 段階的な移行のために残している旧 apiClient。内部では素の fetch を使う。
 * 新しいコードでは型付きの `client`（Hono RPC）の利用を推奨する。
 */
export async function apiClient<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  // 基本ヘッダーに、必要なら認証トークンを足す
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  // 異常系の処理。401 はログインへ、それ以外はエラーとして投げる
  if (!response.ok) {
    if (response.status === 401) {
      removeToken();
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    throw new Error(`API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
