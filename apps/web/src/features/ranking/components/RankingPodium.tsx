import type { RankingEntry, RankingMetric } from "@github-rpg/shared";
import { METRICS, jobLabel } from "../utils/metrics";
import { Avatar } from "./Avatar";

/**
 * 上位3名の表彰台（podium）。
 * 中央が1位で少し大きく持ち上がり、王冠とメダル色（gold/silver/bronze）で順位を表す。
 * アバターは users.avatarUrl の実画像を表示する。
 */
interface RankingPodiumProps {
  top: RankingEntry[]; // 順位順（1位, 2位, 3位）の上位エントリ（最大3件）
  metric: RankingMetric;
}

// 1位を中央に置くための表示順（2位 / 1位 / 3位）
const DISPLAY_ORDER = [1, 0, 2];

// メダルの背景クラス（順位ごと）
const MEDAL_BG: Record<number, string> = {
  1: "bg-rank-gold",
  2: "bg-rank-silver",
  3: "bg-rank-bronze",
};

// 指標値の単位（連続記録のみ「日」）
function unitOf(metric: RankingMetric): string {
  return metric === "streak" ? "日" : "";
}

// 指標値のプレフィックス（レベル・村レベルは「Lv.」）
function prefixOf(metric: RankingMetric): string {
  return metric === "streak" ? "" : "Lv.";
}

export function RankingPodium({ top, metric }: RankingPodiumProps) {
  const config = METRICS[metric];

  // 表彰台に実在するエントリ数（1〜3）。1名のみのときは中央寄せにする
  const filledCount = top.filter(Boolean).length;

  return (
    <div
      className={`grid gap-space-4 sm:gap-space-7 items-end mb-space-7 pt-space-8 ${
        // 2名以上なら3カラム表彰台。1名だけなら中央に1枚だけ置く
        filledCount <= 1
          ? "grid-cols-1 max-w-[280px] mx-auto"
          : "grid-cols-1 sm:grid-cols-3"
      }`}
    >
      {DISPLAY_ORDER.map((idx) => {
        const entry = top[idx];
        // 該当順位がいない場合: PCの3カラムを保つため空スロットを置く（モバイルでは消す）
        if (!entry) {
          return (
            <div key={`empty-${idx}`} aria-hidden="true" className="hidden sm:block" />
          );
        }

        const isFirst = entry.rank === 1;
        // 1位は中央列・少し持ち上げ、モバイルでは並び順を先頭に出す
        const orderClass = isFirst
          ? "order-first sm:order-none sm:-translate-y-space-4"
          : "";
        return (
          <div
            key={entry.username}
            data-testid={`ranking-podium-${entry.username}`}
            className={`relative rounded-2xl px-space-5 pt-space-8 pb-space-7 text-center transition-shadow duration-fast ${orderClass} ${
              isFirst
                ? "border border-cream-line bg-gradient-to-b from-[#fffaf0] to-card shadow-[0_8px_26px_rgba(184,154,94,0.22)]"
                : "border border-line bg-card shadow-card"
            }`}
          >
            {/* メダル（順位バッジ） */}
            <span
              className={`absolute -top-space-5 left-1/2 -translate-x-1/2 grid place-items-center rounded-full text-card font-num font-black border-2 border-card shadow-[0_3px_8px_rgba(0,0,0,0.18)] ${
                MEDAL_BG[entry.rank] ?? "bg-muted"
              } ${isFirst ? "w-[38px] h-[38px] text-md" : "w-8 h-8 text-base"}`}
            >
              {entry.rank}
            </span>

            {/* アバター（実画像 / フォールバック）。1位は少し大きく、王冠を載せる */}
            <span className="relative inline-block mx-auto mt-space-2 mb-space-4">
              {isFirst && (
                <span className="absolute -top-[30px] left-1/2 -translate-x-1/2 text-xl leading-none drop-shadow-sm">
                  {"👑"}
                </span>
              )}
              <Avatar
                src={entry.avatarUrl}
                username={entry.username}
                size={isFirst ? 84 : 72}
                className={
                  isFirst
                    ? "border-2 border-cream-line ring-2 ring-rank-gold/30"
                    : "border-2 border-line"
                }
              />
            </span>

            {/* 名前・職業 */}
            <div className="text-lg font-extrabold text-ink truncate">
              {entry.username}
            </div>
            <div className="text-sm text-muted mt-[2px]">
              {jobLabel(entry.job)}
            </div>

            {/* 選択中の指標値（大きく強調） */}
            <div className="mt-space-4 font-num [font-feature-settings:'tnum'] text-2xl font-black text-ink tracking-[0.4px]">
              {prefixOf(metric) && (
                <span className="text-base text-muted font-bold mr-[2px]">
                  {prefixOf(metric)}
                </span>
              )}
              {config.value(entry)}
              {unitOf(metric) && (
                <span className="text-sm text-muted font-bold ml-[3px]">
                  {unitOf(metric)}
                </span>
              )}
            </div>

            {/* サブ情報（他の2指標を控えめに） */}
            <div className="text-sm text-muted mt-space-2 flex items-center justify-center gap-space-4 whitespace-nowrap">
              {metric !== "level" && <span>Lv.{entry.level}</span>}
              {metric !== "village" && <span>村Lv.{entry.villageLevel}</span>}
              {metric !== "streak" && <span>🔥{entry.streak}日</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
