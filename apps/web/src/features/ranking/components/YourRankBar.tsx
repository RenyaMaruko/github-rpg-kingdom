import type { RankingEntry, RankingMetric } from "@github-rpg/shared";
import { jobLabel } from "../utils/metrics";
import { Avatar } from "./Avatar";

/**
 * 自分の順位を常に把握できるよう、画面下部に固定表示する「あなたの順位」バー。
 * 自分が上位3名（表彰台）に入っていない場合に表示する。
 */
interface YourRankBarProps {
  self: RankingEntry;
  metric: RankingMetric;
}

export function YourRankBar({ self, metric }: YourRankBarProps) {
  return (
    <div
      data-testid="ranking-your-bar"
      className="sticky bottom-space-4 mt-space-7 flex items-center gap-space-4 px-space-7 py-space-5 rounded-xl bg-gradient-to-b from-[#eef6ff] to-[#e3f0fc] border border-highlight-line shadow-[0_-2px_14px_rgba(40,90,140,0.1)]"
    >
      {/* 順位 */}
      <div className="text-center font-num [font-feature-settings:'tnum'] font-black text-lg text-[#3b7fc4] w-[40px] flex-none">
        {self.rank}
      </div>

      {/* アバター + 名前 + YOU */}
      <div className="flex items-center gap-space-4 min-w-0 flex-1">
        <Avatar
          src={self.avatarUrl}
          username={self.username}
          size={40}
          className="flex-none border-2 border-card shadow-[0_1px_4px_rgba(0,0,0,0.15)]"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-space-2">
            <span className="font-extrabold text-ink truncate">
              {self.username}
            </span>
            <span className="flex-none text-xs font-extrabold text-[#3b7fc4] bg-[#d3e7fb] border border-highlight-line rounded-[6px] px-space-2 py-[1px]">
              YOU
            </span>
          </div>
          <div className="text-sm text-muted truncate">
            {jobLabel(self.job)}
          </div>
        </div>
      </div>

      {/* 選択中の指標値 */}
      <div className="text-right font-num [font-feature-settings:'tnum'] font-black text-ink flex-none">
        {metric === "streak" ? (
          <>
            <span className="text-flame">🔥{self.streak}</span>
            <span className="text-sm text-muted font-bold ml-[2px]">日</span>
          </>
        ) : (
          <>
            <span className="text-sm text-muted font-bold mr-[1px]">Lv.</span>
            {metric === "village" ? self.villageLevel : self.level}
          </>
        )}
      </div>
    </div>
  );
}
