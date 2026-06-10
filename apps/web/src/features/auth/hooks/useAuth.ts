import { useQuery } from "@tanstack/react-query";
import { fetchAuthMe } from "../api/auth.api";
import { isAuthenticated } from "../../../lib/auth";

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
