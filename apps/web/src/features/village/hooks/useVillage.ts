import { useQuery } from "@tanstack/react-query";
import { fetchVillage } from "../api/village.api";

/**
 * 現在のユーザーの村を取得するフック。
 * 同期が完了している間（enabled）のみ有効になる。
 */
export function useVillage(enabled: boolean) {
  return useQuery({
    queryKey: ["village", "me"],
    queryFn: fetchVillage,
    enabled,
    retry: 2,
    refetchOnWindowFocus: true,
  });
}
