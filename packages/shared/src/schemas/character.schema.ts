import { z } from "zod";

// ゲーム内で利用できる職業の種類。
// ユーザーの活動傾向に応じて、いずれかの職業が割り当てられる
export const JobTypeSchema = z.enum([
  "warrior",    // 戦士 - コミット中心のユーザー
  "sage",       // 賢者 - レビュー中心のユーザー
  "adventurer", // 冒険者 - バランス型 / Issue 中心のユーザー
  "hero",       // 勇者 - OSS への貢献者
]);

export type JobType = z.infer<typeof JobTypeSchema>;

// 職業の表示名（英語）。
export const JOB_DISPLAY_NAMES: Record<JobType, string> = {
  warrior: "Warrior",
  sage: "Sage",
  adventurer: "Adventurer",
  hero: "Hero",
};

// 職業の表示名（日本語）。参考デザインとの見た目合わせに使う。
export const JOB_DISPLAY_NAMES_JA: Record<JobType, string> = {
  warrior: "\u6226\u58EB",      // 戦士
  sage: "\u8CE2\u8005",          // 賢者
  adventurer: "\u5192\u967A\u8005", // 冒険者
  hero: "\u52C7\u8005",          // 勇者
};

// キャラクターのステータス（HP / 攻撃 / 知力 / 器用さ）のスキーマ。
export const CharacterStatsSchema = z.object({
  hp: z.number(),
  attack: z.number(),
  intelligence: z.number(),
  dexterity: z.number(),
});

export type CharacterStats = z.infer<typeof CharacterStatsSchema>;

// API から返されるキャラクターの完全なスキーマ。
// レベル・職業・累計EXP・各ステータスを含む
export const CharacterSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  level: z.number(),
  job: JobTypeSchema,
  totalExp: z.number(),
  hp: z.number(),
  attack: z.number(),
  intelligence: z.number(),
  dexterity: z.number(),
  // 最終同期時刻（ISO文字列）。同期のたびに DB の updated_at が更新される
  updatedAt: z.string(),
});

export type Character = z.infer<typeof CharacterSchema>;

// アクション種別ごとの獲得EXP。活動の種類に応じて重み付けして合算する
export const EXP_TABLE = {
  commit: 10,
  pr_created: 50,
  pr_merged: 100,
  issue: 30,
  review: 20,
} as const;

// レベル計算用の定数。
//
// 計算式: level = round(A * ln(totalExp + B) + C)
//
// キャリブレーションの目標値:
// - 100 コミット（約 1,000 EXP） -> Lv 15
// - 1,000 コミット（約 10,000 EXP） -> Lv 35
// - 5,000 コミット（約 50,000 EXP） -> Lv 55
//
// これらの定数は上記3点を満たすように連立方程式を解いて導出している。
// バックエンド（characters.model.ts）とフロントエンド（CharacterCard.tsx）で
// 共有し、レベル/EXP 計算の結果を一致させる
const _LEVEL_B = 50_000_000 / 31_000;
const _LEVEL_A = 20 / (Math.log(10000 + _LEVEL_B) - Math.log(1000 + _LEVEL_B));
const _LEVEL_C = 15 - _LEVEL_A * Math.log(1000 + _LEVEL_B);

// レベル計算式 level = round(A * ln(totalExp + B) + C) で使う3定数をまとめたもの
export const LEVEL_CONSTANTS = {
  A: _LEVEL_A,
  B: _LEVEL_B,
  C: _LEVEL_C,
};

// キャラクター計算（レベル・職業・ステータス算出）の入力となる活動サマリーのスキーマ。
export const ActivityInputSchema = z.object({
  totalCommits: z.number(),
  totalPRsCreated: z.number(),
  totalPRsMerged: z.number(),
  totalReviews: z.number(),
  totalIssues: z.number(),
  ossContributions: z.number(), // 自分が所有していないリポジトリへの貢献数
});

export type ActivityInput = z.infer<typeof ActivityInputSchema>;
