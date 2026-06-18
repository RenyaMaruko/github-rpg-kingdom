import { useEffect, useState } from "react";
import type { RankingEntry, RankingMetric } from "@github-rpg/shared";
import { jobLabel } from "../utils/metrics";
import { Avatar } from "./Avatar";

/**
 * ランキングのテーブル。
 * ヘッダー（順位・冒険者・レベル・村Lv・連続記録）と各行を表示する。
 * 選択中の指標の列を強調し、自分の行はハイライト（YOU タグ付き）する。
 *
 * 行数が多い場合は最初は一定数だけ表示し、「もっと見る」で段階的に追加表示する。
 * （データは全件取得済みなのでクライアント側で表示件数を増やすだけ）
 *
 * 表彰台に出した上位3名を除いた4位以下を rows として受け取る前提だが、
 * ユーザーが少ない場合は全件渡されても破綻しない。
 */
interface RankingTableProps {
  rows: RankingEntry[];
  metric: RankingMetric;
}

// 初期表示件数と「もっと見る」1回あたりの追加件数
const PAGE_SIZE = 10;

// 数値セル。指標が一致する列は ink（強調）、それ以外は ink-soft（控えめ）にする
function NumCell({
  children,
  lead,
  className = "",
}: {
  children: React.ReactNode;
  lead: boolean;
  className?: string;
}) {
  return (
    <div
      className={`text-right font-num [font-feature-settings:'tnum'] font-bold ${
        lead ? "text-ink" : "text-ink-soft"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function RankingTable({ rows, metric }: RankingTableProps) {
  // 現在の表示件数。指標を切り替えたら初期件数に戻す
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [metric]);

  // 表示する行と、まだ隠れている残り件数
  const visibleRows = rows.slice(0, visibleCount);
  const remaining = rows.length - visibleRows.length;

  // ヘッダー列ラベルの強調判定用ヘルパー
  const headClass = (col: RankingMetric) =>
    `text-right text-sm font-extrabold tracking-[0.5px] uppercase ${
      col === metric ? "text-cream" : "text-muted"
    }`;

  return (
    <div className="bg-card border border-line rounded-2xl shadow-card overflow-hidden">
      {/* ヘッダー行（狭い画面では数値列の一部を隠す） */}
      <div className="grid grid-cols-[48px_1fr_72px_72px] sm:grid-cols-[64px_1fr_96px_96px_110px] items-center px-space-7 py-space-4 bg-[#fafbfc] border-b border-line">
        <div className="text-center text-sm font-extrabold tracking-[0.5px] uppercase text-muted">
          順位
        </div>
        <div className="text-sm font-extrabold tracking-[0.5px] uppercase text-muted">
          冒険者
        </div>
        <div className={headClass("level")}>Lv</div>
        <div className={`${headClass("village")} hidden sm:block`}>村Lv</div>
        <div className={headClass("streak")}>連続</div>
      </div>

      {/* 各行（表示件数分だけ描画する） */}
      {visibleRows.map((entry) => (
        <div
          key={entry.username}
          data-testid={`ranking-row-${entry.username}`}
          className={`grid grid-cols-[48px_1fr_72px_72px] sm:grid-cols-[64px_1fr_96px_96px_110px] items-center px-space-7 py-space-4 border-b border-line-soft last:border-b-0 transition-colors duration-fast ${
            entry.isSelf
              ? "bg-highlight-bg hover:bg-[#dfeefb]"
              : "hover:bg-[#fafbfc]"
          }`}
        >
          {/* 順位 */}
          <div className="text-center font-num [font-feature-settings:'tnum'] font-black text-base text-muted">
            {entry.rank}
          </div>

          {/* 冒険者（アバター + 名前 + 職業） */}
          <div className="flex items-center gap-space-4 min-w-0">
            <Avatar
              src={entry.avatarUrl}
              username={entry.username}
              size={38}
              className="flex-none border border-line"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-space-2">
                <span
                  className={`truncate ${
                    entry.isSelf ? "font-extrabold text-ink" : "font-bold text-ink"
                  }`}
                >
                  {entry.username}
                </span>
                {entry.isSelf && (
                  <span className="flex-none text-xs font-extrabold text-[#3b7fc4] bg-[#d3e7fb] border border-highlight-line rounded-[6px] px-space-2 py-[1px]">
                    YOU
                  </span>
                )}
              </div>
              <div className="text-sm text-muted truncate">
                {jobLabel(entry.job)}
              </div>
            </div>
          </div>

          {/* レベル */}
          <NumCell lead={metric === "level"}>
            <span className="text-sm text-muted font-bold mr-[1px]">Lv.</span>
            {entry.level}
          </NumCell>

          {/* 村レベル（狭い画面では非表示） */}
          <NumCell lead={metric === "village"} className="hidden sm:block">
            <span className="text-sm text-muted font-bold mr-[1px]">Lv.</span>
            {entry.villageLevel}
          </NumCell>

          {/* 連続記録 */}
          <NumCell lead={metric === "streak"}>
            <span className="text-flame font-black">🔥{entry.streak}</span>
            <span className="text-sm text-muted font-bold ml-[2px]">日</span>
          </NumCell>
        </div>
      ))}

      {/* フッター: まだ隠れている行があれば「もっと見る」で追加表示する */}
      {remaining > 0 && (
        <div className="p-space-3 text-center border-t border-line">
          <button
            type="button"
            data-testid="ranking-show-more"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className="border border-cream-line bg-card text-[#8a7338] font-bold text-sm rounded-[9px] px-space-6 py-space-3 cursor-pointer transition-colors duration-fast hover:bg-cream-soft"
          >
            もっと見る（残り{remaining}件）
          </button>
        </div>
      )}
    </div>
  );
}
