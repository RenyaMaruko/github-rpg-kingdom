import { useNavigate } from "@tanstack/react-router";

/**
 * クイックアクションのカード群コンポーネント。
 * 実装済みの画面（村の様子・ランキング）へのショートカットを2枚のカードで表示する。
 * クリックで対象画面へ遷移する。
 */
export function QuickActions() {
  const navigate = useNavigate();

  return (
    <div
      data-testid="quick-actions"
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-4">
        クイックアクション
      </div>
      <div className="flex flex-col gap-space-4">
        {/* 村の様子カード → /village */}
        <button
          type="button"
          data-testid="quick-action-village"
          onClick={() => navigate({ to: "/village" })}
          className="quick-banner relative rounded-lg overflow-hidden h-[100px] border border-line cursor-pointer flex items-end text-left"
        >
          {/* 背景プレースホルダー（緑がかった色） */}
          <span className="absolute inset-0 bg-[#e9efe9] bg-[repeating-linear-gradient(45deg,#dfe9df_0_7px,#e9efe9_7px_14px)] grid place-items-center text-[#90a193] font-['Outfit',monospace] text-[9.5px] font-semibold tracking-[0.4px]">
            village banner art
          </span>
          {/* グラデーションのオーバーレイ */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,30,25,.55),rgba(20,30,25,0)_60%)] z-[1]" />
          {/* ラベル */}
          <span className="relative z-[2] text-white font-bold text-md py-[11px] px-space-5 flex items-center gap-2 [text-shadow:0_1px_3px_rgba(0,0,0,.5)]">
            {"🏨"} 村の様子を見る
          </span>
        </button>

        {/* ランキングカード → /ranking */}
        <button
          type="button"
          data-testid="quick-action-ranking"
          onClick={() => navigate({ to: "/ranking" })}
          className="quick-banner relative rounded-lg overflow-hidden h-[100px] border border-line cursor-pointer flex items-end text-left"
        >
          {/* 背景プレースホルダー（クリーム系の色） */}
          <span className="absolute inset-0 bg-[#f3eede] bg-[repeating-linear-gradient(45deg,#ece3c9_0_7px,#f3eede_7px_14px)] grid place-items-center text-[#b3a473] font-['Outfit',monospace] text-[9.5px] font-semibold tracking-[0.4px]">
            ranking banner art
          </span>
          {/* グラデーションのオーバーレイ */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(30,25,15,.55),rgba(30,25,15,0)_60%)] z-[1]" />
          {/* ラベル */}
          <span className="relative z-[2] text-white font-bold text-md py-[11px] px-space-5 flex items-center gap-2 [text-shadow:0_1px_3px_rgba(0,0,0,.5)]">
            {"🏆"} ランキングを見る
          </span>
        </button>
      </div>
    </div>
  );
}
