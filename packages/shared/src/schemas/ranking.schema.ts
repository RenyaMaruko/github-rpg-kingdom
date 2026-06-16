import { z } from "zod";

// ランキングの指標（メトリクス）。
// - level:   ユーザーのキャラクターレベル（characters.level）
// - village: 村レベル（villages.level）
// - streak:  連続コントリビューション日数（characters.streak）
export const RankingMetricSchema = z.enum(["level", "village", "streak"]);

export type RankingMetric = z.infer<typeof RankingMetricSchema>;

// ランキング1行分のスキーマ。
// 全ユーザーを JOIN して取得し、選択中の指標で降順ソートして順位(rank)を付与する。
export const RankingEntrySchema = z.object({
  rank: z.number(), // 順位（1始まり）
  username: z.string(), // GitHub ユーザー名
  avatarUrl: z.string(), // アバター画像 URL
  job: z.string(), // 職業（英語スラッグ。表示はフロントで日本語化する）
  level: z.number(), // キャラクターレベル
  villageLevel: z.number(), // 村レベル
  streak: z.number(), // 連続コントリビューション日数
  isSelf: z.boolean(), // リクエストユーザー本人かどうか
});

export type RankingEntry = z.infer<typeof RankingEntrySchema>;

// ランキング取得 API のレスポンススキーマ。
// 選択中の指標と、順位付け済みのエントリ配列を返す。
export const RankingResponseSchema = z.object({
  metric: RankingMetricSchema,
  entries: z.array(RankingEntrySchema),
});

export type RankingResponse = z.infer<typeof RankingResponseSchema>;
