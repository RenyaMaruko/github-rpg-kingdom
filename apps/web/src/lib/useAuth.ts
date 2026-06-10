import { useQuery } from "@tanstack/react-query";
import { isAuthenticated } from "./auth";
import { client } from "./api-client";
import type { AuthStatus } from "@github-rpg/shared";

async function fetchAuthMe(): Promise<AuthStatus> {
  const res = await client.auth.me.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();
  return data as AuthStatus;
}

export function useAuth() {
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
