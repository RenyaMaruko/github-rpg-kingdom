import { useQuery } from "@tanstack/react-query";
import { fetchCharacter } from "../api/character.api";

/**
 * 現在のログインユーザーのキャラクターを取得するフック。
 * 同期（sync）が完了したときだけ有効になる。
 */
export function useCharacter(enabled: boolean) {
  return useQuery({
    queryKey: ["character", "me"],
    queryFn: fetchCharacter,
    enabled,
    retry: 2,
    // ウィンドウにフォーカスが戻ったら再取得し、キャラの更新を反映する
    refetchOnWindowFocus: true,
  });
}
