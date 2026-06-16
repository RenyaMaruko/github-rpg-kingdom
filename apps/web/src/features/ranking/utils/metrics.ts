import type { RankingMetric, RankingEntry } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA, type JobType } from "@github-rpg/shared";

// 各指標のラベル・表示プレフィックス・単位の定義。
// タブのラベルや表彰台・テーブルの数値表示に使う
export interface MetricConfig {
  key: RankingMetric;
  label: string;
  // RankingEntry からその指標の生値を取り出す
  value: (entry: RankingEntry) => number;
}

// 3つの指標の定義（レベル / 村レベル / 連続記録）
export const METRICS: Record<RankingMetric, MetricConfig> = {
  level: {
    key: "level",
    label: "レベル",
    value: (e) => e.level,
  },
  village: {
    key: "village",
    label: "村レベル",
    value: (e) => e.villageLevel,
  },
  streak: {
    key: "streak",
    label: "連続記録",
    value: (e) => e.streak,
  },
};

// タブ表示順
export const METRIC_ORDER: RankingMetric[] = ["level", "village", "streak"];

/**
 * 職業の英語スラッグを日本語表示名に変換する。
 * 未知の値（将来追加された職業など）はそのまま返す。
 */
export function jobLabel(job: string): string {
  return JOB_DISPLAY_NAMES_JA[job as JobType] ?? job;
}
