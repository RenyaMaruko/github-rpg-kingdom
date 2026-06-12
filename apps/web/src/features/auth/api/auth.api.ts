import { client } from "../../../lib/api-client";
import type { AuthStatus } from "@github-rpg/shared";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// GitHub OAuth のログイン開始 URL を組み立てて返す
export function getLoginUrl(): string {
  return `${API_URL}/auth/login`;
}

// 現在のログインユーザー情報を API から取得する
export async function fetchAuthMe(): Promise<AuthStatus> {
  const res = await client.auth.me.$get();
  // 失敗時はエラーを投げて呼び出し側に伝える
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();
  return data as AuthStatus;
}
