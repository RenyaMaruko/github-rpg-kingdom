import type { Character, Village } from "@github-rpg/shared";
import { useShareText } from "../hooks/useShareText";
import { trackEvent } from "../../../lib/analytics";

interface ShareButtonProps {
  character: Character | null;
  village: Village | null;
}

/**
 * X（Twitter）のシェアダイアログを新しいタブで開くシェアボタン。
 * キャラクター・村の情報から共有テキストを組み立てて投稿画面に渡す。
 */
export function ShareButton({ character, village }: ShareButtonProps) {
  const { openShare } = useShareText({ character, village });

  // シェアクリックを計測してから共有ダイアログを開く（SNS拡散の指標）
  const handleShare = () => {
    trackEvent("share", { method: "twitter" });
    openShare();
  };

  return (
    <button
      onClick={handleShare}
      data-testid="share-button"
      className="inline-flex items-center gap-[7px] border border-cream-line bg-cream-soft text-[#876f38] text-base font-bold py-[7px] px-space-5 rounded-md cursor-pointer font-sans transition-colors duration-fast hover:bg-[#f1e8d2]"
    >
      {/* X（Twitter）アイコン — シンプルな表現 */}
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
      Share
    </button>
  );
}
