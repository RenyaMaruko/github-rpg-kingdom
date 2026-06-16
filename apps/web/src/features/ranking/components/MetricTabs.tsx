import type { RankingMetric } from "@github-rpg/shared";
import { METRICS, METRIC_ORDER } from "../utils/metrics";

/**
 * ランキングの指標切替タブ（レベル / 村レベル / 連続記録）。
 * セグメントコントロール風で、選択中のタブを白背景＋影で強調する。
 */
interface MetricTabsProps {
  metric: RankingMetric;
  onChange: (metric: RankingMetric) => void;
}

// 各指標のアイコン SVG パス（fill 系）
const METRIC_ICON: Record<RankingMetric, string> = {
  level: "M5 16l-2-9 5 4 4-7 4 7 5-4-2 9z",
  village: "M4 21V9l8-5 8 5v12H4zM9 21v-6h6v6",
  streak: "M12 2c1 4-2 5-2 8a2 2 0 0 0 4 0c2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 5-6 5-14z",
};

export function MetricTabs({ metric, onChange }: MetricTabsProps) {
  return (
    <div className="inline-flex bg-line-soft rounded-md p-[3px] gap-[2px]">
      {METRIC_ORDER.map((key) => {
        const active = key === metric;
        return (
          <button
            key={key}
            type="button"
            data-testid={`ranking-metric-${key}`}
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={
              active
                ? "flex items-center gap-space-2 px-space-5 py-space-3 rounded-sm text-base font-bold text-ink bg-card shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition-colors duration-fast"
                : "flex items-center gap-space-2 px-space-5 py-space-3 rounded-sm text-base font-bold text-muted bg-transparent transition-colors duration-fast hover:text-ink-soft"
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill={key === "village" ? "none" : "currentColor"}
              stroke={key === "village" ? "currentColor" : "none"}
              strokeWidth={key === "village" ? 2 : undefined}
              width="14"
              height="14"
              aria-hidden="true"
            >
              <path d={METRIC_ICON[key]} />
            </svg>
            {METRICS[key].label}
          </button>
        );
      })}
    </div>
  );
}
