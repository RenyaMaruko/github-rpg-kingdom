import { QueryClient } from "@tanstack/react-query";

/**
 * アプリ全体で共有する TanStack Query のクライアント。
 * データは5分間は新鮮（staleTime）とみなし、失敗時のリトライは1回までとする。
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5分間はキャッシュを新鮮として再取得しない
      retry: 1, // 失敗時のリトライは1回まで
    },
  },
});
