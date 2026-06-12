import { useQuery } from "@tanstack/react-query";
import { isAuthenticated } from "./auth";
import { client } from "./api-client";
import type { AuthStatus } from "@github-rpg/shared";

// /auth/me を叩いて現在のログインユーザー情報を取得する
async function fetchAuthMe(): Promise<AuthStatus> {
  const res = await client.auth.me.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();
  return data as AuthStatus;
}

/**
 * 現在の認証状態とログインユーザーを取得するフック。
 * ローカルにトークンがある時だけ /auth/me を問い合わせ、
 * トークンの有無とサーバー側の判定の両方が揃った場合に認証済みとみなす。
 */
export function useAuth() {
  // トークンを持っている時だけ認証状態を問い合わせる
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchAuthMe,
    enabled: isAuthenticated(),
    retry: false,
  });

  return {
    user: query.data?.user ?? null,
    isLoading: query.isLoading,
    isAuthenticated: isAuthenticated() && query.data?.authenticated === true,
    error: query.error,
  };
}
