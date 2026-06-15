import { useQuery } from "@tanstack/react-query";
import { fetchVillageMembers } from "../api/village-members.api";

/**
 * 現在のユーザーの村の住人一覧を取得するフック。
 * 同期が完了している前提の画面（enabled）でのみ有効になる。
 */
export function useVillageMembers(enabled: boolean) {
  return useQuery({
    queryKey: ["village", "members"],
    queryFn: fetchVillageMembers,
    enabled,
    retry: 2,
    refetchOnWindowFocus: true,
  });
}
