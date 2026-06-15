/**
 * クイックアクションのカード群コンポーネント。
 * プレースホルダーのバナー画像付きで2枚のアクションカードを表示する。
 * MVP 段階ではリンクのみで、実際の機能はまだ繋がっていない。
 */

export function QuickActions() {
  return (
    <div
      data-testid="quick-actions"
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-4">
        {"\u30AF\u30A4\u30C3\u30AF\u30A2\u30AF\u30B7\u30E7\u30F3"}
      </div>
      <div className="flex flex-col gap-space-4">
        {/* クエストカード */}
        <div
          className="quick-banner relative rounded-lg overflow-hidden h-[100px] border border-line cursor-pointer flex items-end"
          onClick={() => {}}
        >
          {/* 背景プレースホルダー */}
          <span className="absolute inset-0 bg-[#eef0f2] bg-[repeating-linear-gradient(45deg,#e6e9ec_0_7px,#eef1f4_7px_14px)] grid place-items-center text-[#a7afb8] font-['Outfit',monospace] text-[9.5px] font-semibold tracking-[0.4px]">
            quest banner art
          </span>
          {/* グラデーションのオーバーレイ */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,30,25,.55),rgba(20,30,25,0)_60%)] z-[1]" />
          {/* ラベル */}
          <span className="relative z-[2] text-white font-bold text-md py-[11px] px-space-5 flex items-center gap-2 [text-shadow:0_1px_3px_rgba(0,0,0,.5)]">
            {"\uD83D\uDCDC"} {"\u30AF\u30A8\u30B9\u30C8\u4E00\u89A7"}
          </span>
        </div>

        {/* 村カード */}
        <div
          className="quick-banner relative rounded-lg overflow-hidden h-[100px] border border-line cursor-pointer flex items-end"
          onClick={() => {}}
        >
          {/* 背景プレースホルダー（緑がかった色） */}
          <span className="absolute inset-0 bg-[#e9efe9] bg-[repeating-linear-gradient(45deg,#dfe9df_0_7px,#e9efe9_7px_14px)] grid place-items-center text-[#90a193] font-['Outfit',monospace] text-[9.5px] font-semibold tracking-[0.4px]">
            village banner art
          </span>
          {/* グラデーションのオーバーレイ */}
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,30,25,.55),rgba(20,30,25,0)_60%)] z-[1]" />
          {/* ラベル */}
          <span className="relative z-[2] text-white font-bold text-md py-[11px] px-space-5 flex items-center gap-2 [text-shadow:0_1px_3px_rgba(0,0,0,.5)]">
            {"\uD83C\uDFE8"} {"\u6751\u306E\u69D8\u5B50\u3092\u898B\u308B"}
          </span>
        </div>
      </div>
    </div>
  );
}
