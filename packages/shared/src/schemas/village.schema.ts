import { z } from "zod";

// 村の建物の種類。
// 各建物は特定の GitHub 活動に対応しており、その件数に応じてレベルが決まる
export const BuildingTypeSchema = z.enum([
  "smithy",   // 鍛冶屋 - コミット数に基づく
  "research", // 研究所 - PR作成数に基づく
  "castle",   // 城 - PRマージ数に基づく
  "farm",     // 農場 - 解決した Issue 数に基づく
  "library",  // 図書館 - レビュー数に基づく
]);

export type BuildingType = z.infer<typeof BuildingTypeSchema>;

// 建物の表示名（英語）。
export const BUILDING_DISPLAY_NAMES: Record<BuildingType, string> = {
  smithy: "Smithy",
  research: "Research",
  castle: "Castle",
  farm: "Farm",
  library: "Library",
};

// 建物の表示名（日本語）。
export const BUILDING_DISPLAY_NAMES_JA: Record<BuildingType, string> = {
  smithy: "\u935B\u51B6\u5C4B",  // 鍛冶屋
  research: "\u7814\u7A76\u6240",  // 研究所
  castle: "\u57CE",               // 城
  farm: "\u8FB2\u5834",           // 農場
  library: "\u56F3\u66F8\u9928",  // 図書館
};

// 各建物のレベルをまとめたスキーマ。
export const BuildingLevelsSchema = z.object({
  smithy: z.number(),
  research: z.number(),
  castle: z.number(),
  farm: z.number(),
  library: z.number(),
});

export type BuildingLevels = z.infer<typeof BuildingLevelsSchema>;

// API から返される村の完全なスキーマ。
// 村レベル・人口・各建物のレベルを含む
export const VillageSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string(),
  level: z.number(),
  population: z.number(),
  smithyLevel: z.number(),
  researchLevel: z.number(),
  castleLevel: z.number(),
  farmLevel: z.number(),
  libraryLevel: z.number(),
});

export type Village = z.infer<typeof VillageSchema>;

// 村の住人（協働メンバー）1人分のスキーマ。
// 住人 = 村の持ち主が関わったリポジトリの collaborator。
// 住人一覧画面でアバターと GitHub ユーザー名を表示するのに使う。
export const VillageMemberSchema = z.object({
  login: z.string(),
  avatarUrl: z.string(),
  // 自分自身（村の持ち主）かどうか。一覧で先頭に置き「あなた」バッジを出すのに使う
  isSelf: z.boolean(),
});

export type VillageMember = z.infer<typeof VillageMemberSchema>;

// 住人一覧 API のレスポンススキーマ。
export const VillageMembersResponseSchema = z.object({
  members: z.array(VillageMemberSchema),
});

export type VillageMembersResponse = z.infer<typeof VillageMembersResponseSchema>;

// 建物レベル計算用の定数。
//
// 建物レベルは対数カーブで算出する:
//   level = floor(A * ln(count + 1)) + 1
//
// A はスケーリング係数。
//
// この式により次が保証される:
// - 活動 0 -> レベル 1（最低保証）
// - 少しの活動でも意味のあるレベルが付く
// - 活動が非常に多くてもレベルが天井知らずに膨らまない
//
// キャリブレーションの目標値（おおよそ）:
// - 10 件 -> Lv 3
// - 50 件 -> Lv 5
// - 200 件 -> Lv 7
// - 1000 件 -> Lv 9
// - 5000 件 -> Lv 11
export const BUILDING_LEVEL_SCALE = 1.2;

// 村レベル計算用の定数。
//
// 村レベル = floor(全建物レベルの合計 / 5) + 1
// つまり建物レベルの平均を切り捨て、それに 1 を足した値が村レベルになる
export const VILLAGE_LEVEL_DIVISOR = 5;

// 人口（協働メンバー数）が取得できなかった場合に保証する最低人口。
// 自分自身は必ず村にいるため、最低でも 1 人とする。
export const POPULATION_MINIMUM = 1;
