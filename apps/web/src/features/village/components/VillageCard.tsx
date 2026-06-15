import type { Village } from "@github-rpg/shared";
import { BUILDING_DISPLAY_NAMES_JA } from "@github-rpg/shared";
import type { BuildingType } from "@github-rpg/shared";

interface VillageCardProps {
  village: Village;
}

/**
 * 村の名前・レベル・人口、および各建物のレベルを表示する村カードコンポーネント。
 */
export function VillageCard({ village }: VillageCardProps) {
  // 表示する建物を種別とレベルの配列にまとめる
  const buildings: Array<{ type: BuildingType; level: number }> = [
    { type: "smithy", level: village.smithyLevel },
    { type: "research", level: village.researchLevel },
    { type: "castle", level: village.castleLevel },
    { type: "farm", level: village.farmLevel },
    { type: "library", level: village.libraryLevel },
  ];

  return (
    <div
      data-testid="village-card"
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      {/* ヘッダー（村名とレベル） */}
      <div className="flex justify-between items-start mb-space-5">
        <div>
          <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-2">
            村
          </div>
          <div
            data-testid="village-name"
            className="text-xl font-black text-ink leading-[1.2]"
          >
            {village.name}
          </div>
        </div>
        <div className="text-right">
          <div
            data-testid="village-level"
            className="font-num [font-feature-settings:'tnum'] text-4xl font-black leading-none tracking-[0.5px] text-ink"
          >
            <small className="text-[16px] text-muted font-bold mr-[2px]">
              Lv.
            </small>
            {village.level}
          </div>
        </div>
      </div>

      {/* 人口 */}
      <div
        data-testid="village-population"
        className="flex items-center gap-space-2 mb-space-5 py-[8px] px-space-4 bg-cream-soft rounded-md border border-cream-line"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          className="shrink-0"
        >
          <circle cx="8" cy="5" r="3" fill="#876f38" opacity="0.6" />
          <path
            d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"
            stroke="#876f38"
            strokeWidth="1.5"
            fill="none"
            opacity="0.6"
          />
        </svg>
        <span className="text-[12px] text-[#876f38] font-bold">人口</span>
        <span
          data-testid="village-population-value"
          className="ml-auto font-num [font-feature-settings:'tnum'] text-xl font-black text-[#876f38]"
        >
          {village.population.toLocaleString()}
          {/* 人口は「N人」表記。単位の「人」だけ本文フォントで小さく添える */}
          <span className="font-sans text-[12px] font-bold ml-[2px]">
            {"人"}
          </span>
        </span>
      </div>

      {/* 建物一覧 */}
      <div className="flex flex-col gap-space-3">
        {buildings.map((building) => (
          <BuildingRow
            key={building.type}
            type={building.type}
            level={building.level}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 建物1種類分の行。アイコン・表示名・レベルを横並びで表示する。
 */
function BuildingRow({ type, level }: { type: BuildingType; level: number }) {
  const displayName = BUILDING_DISPLAY_NAMES_JA[type];
  const color = BUILDING_COLORS[type];
  const testId = `building-${type}`;

  return (
    <div
      data-testid={testId}
      className="flex items-center gap-space-3 text-base"
    >
      <BuildingIcon type={type} color={color} />
      <span className="text-ink-soft">{displayName}</span>
      <span
        data-testid={`${testId}-level`}
        className="ml-auto font-bold font-num [font-feature-settings:'tnum'] text-ink"
      >
        Lv.{level}
      </span>
    </div>
  );
}

// 建物種別ごとのアクセントカラー。活動種別のカラーと対応づけている
const BUILDING_COLORS: Record<BuildingType, string> = {
  smithy: "#e2883a",   // PRのカラー（鍛冶屋に合う暖かいオレンジ）
  research: "#4a8fd6", // PR作成数のカラー（研究所に合う青）
  castle: "#c9a23f",   // Issueのカラー（城に合う金）
  farm: "#3a9d52",    // 農場用のグリーン
  library: "#7d8a97", // レビューのカラー（図書館に合うグレーブルー）
};

/**
 * 建物種別ごとに対応するシンプルなSVGアイコンを返す。
 */
function BuildingIcon({ type, color }: { type: BuildingType; color: string }) {
  // 建物種別ごとに分岐してアイコンを描画する
  switch (type) {
    case "smithy":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="8" width="11" height="6" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="4" width="5" height="10" rx="1" fill={color} opacity="0.6" />
        </svg>
      );
    case "research":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <path d="M8.5 3L3 8h2v5h9V8h2L8.5 3z" fill={color} opacity="0.5" />
        </svg>
      );
    case "castle":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="4" y="6" width="9" height="8" fill={color} opacity="0.3" />
          <rect x="3" y="3" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="7" y="3" width="3" height="11" fill={color} opacity="0.6" />
          <rect x="12" y="3" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
    case "farm":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="10" width="11" height="4" rx="1" fill={color} opacity="0.3" />
          <line x1="5" y1="10" x2="5" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="8.5" y1="10" x2="8.5" y2="4" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="12" y1="10" x2="12" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
        </svg>
      );
    case "library":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="4" width="11" height="2" rx="0.5" fill={color} opacity="0.5" />
          <rect x="4" y="6" width="9" height="7" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="7" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="9" y="7" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
  }
}
