import type { BuildingType, Village, ActivitySummary } from "@github-rpg/shared";

/**
 * 村画面に表示する各建物のメタ情報。
 *
 * 建物キー・表示名・画像プレフィックス・対応する活動の説明、
 * そして「村データのどのレベルか」「活動サマリーのどの件数か」を取り出す関数をまとめる。
 * village.html の配置を参考に、背景画像上での座標（%）も持たせている。
 */
export interface BuildingMeta {
  key: BuildingType;
  /** 建物の日本語表示名。 */
  name: string;
  /** 画像ファイルのプレフィックス（例: blacksmith）。 */
  imagePrefix: string;
  /** この建物が表す活動の名称（例: コミット）。 */
  activityLabel: string;
  /** 建物が何を表すかの簡潔な説明文。 */
  description: string;
  /** マップ背景上の配置（左からの割合 %）。 */
  x: number;
  /** マップ背景上の配置（上からの割合 %）。 */
  y: number;
  /** 村データからこの建物のレベルを取り出す。 */
  getLevel: (village: Village) => number;
  /** 活動サマリーからこの建物の元になる活動数を取り出す。 */
  getCount: (summary: ActivitySummary) => number;
}

// 5つの建物の定義。表示順・マップ配置もここで決める
export const BUILDINGS: BuildingMeta[] = [
  {
    key: "castle",
    name: "城",
    imagePrefix: "castle",
    activityLabel: "PRマージ",
    description:
      "村の中枢となる城。マージされた Pull Request が積み重なるほど威容を増していく。",
    x: 50,
    y: 28,
    getLevel: (v) => v.castleLevel,
    getCount: (s) => s.totalPRsMerged,
  },
  {
    key: "smithy",
    name: "鍛冶屋",
    imagePrefix: "blacksmith",
    activityLabel: "コミット",
    description:
      "日々のコミットを打ち鍛える鍛冶屋。積み上げたコミットの数だけ設備が充実していく。",
    x: 22,
    y: 40,
    getLevel: (v) => v.smithyLevel,
    getCount: (s) => s.totalCommits,
  },
  {
    key: "research",
    name: "研究所",
    imagePrefix: "research",
    activityLabel: "PR作成",
    description:
      "新たな機能を試みる研究所。作成した Pull Request が増えるほど研究が進む。",
    x: 78,
    y: 40,
    getLevel: (v) => v.researchLevel,
    getCount: (s) => s.totalPRsCreated,
  },
  {
    key: "farm",
    name: "農場",
    imagePrefix: "farm",
    activityLabel: "Issue解決",
    description:
      "村を支える農場。解決した Issue の数だけ実りが増え、村の暮らしが豊かになる。",
    x: 33,
    y: 68,
    getLevel: (v) => v.farmLevel,
    getCount: (s) => s.totalIssues,
  },
  {
    key: "library",
    name: "図書館",
    imagePrefix: "library",
    activityLabel: "レビュー",
    description:
      "知識を蓄える図書館。コードレビューを重ねるほど蔵書が充実していく。",
    x: 68,
    y: 68,
    getLevel: (v) => v.libraryLevel,
    getCount: (s) => s.totalReviews,
  },
];

// キーから建物メタを引くためのマップ
export const BUILDING_BY_KEY: Record<BuildingType, BuildingMeta> =
  BUILDINGS.reduce(
    (acc, b) => {
      acc[b.key] = b;
      return acc;
    },
    {} as Record<BuildingType, BuildingMeta>,
  );
