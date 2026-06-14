import type { Village } from "@github-rpg/shared";
import { BUILDING_DISPLAY_NAMES } from "@github-rpg/shared";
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
    { type: "house", level: village.houseLevel },
    { type: "castle", level: village.castleLevel },
    { type: "farm", level: village.farmLevel },
    { type: "library", level: village.libraryLevel },
  ];

  return (
    <div
      data-testid="village-card"
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e9ebee",
        borderRadius: "14px",
        padding: "18px",
        boxShadow:
          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
      }}
    >
      {/* ヘッダー（村名とレベル） */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "14px",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#4a5663",
              letterSpacing: "0.3px",
              marginBottom: "6px",
            }}
          >
            VILLAGE
          </div>
          <div
            data-testid="village-name"
            style={{
              fontSize: "18px",
              fontWeight: 900,
              color: "#2c3744",
              lineHeight: 1.2,
            }}
          >
            {village.name}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            data-testid="village-level"
            style={{
              fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
              fontFeatureSettings: '"tnum"',
              fontSize: "34px",
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: "0.5px",
              color: "#2c3744",
            }}
          >
            <small
              style={{
                fontSize: "16px",
                color: "#919ba6",
                fontWeight: 700,
                marginRight: "2px",
              }}
            >
              Lv.
            </small>
            {village.level}
          </div>
        </div>
      </div>

      {/* 人口 */}
      <div
        data-testid="village-population"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          marginBottom: "14px",
          padding: "8px 12px",
          backgroundColor: "#f7f1e3",
          borderRadius: "9px",
          border: "1px solid #e3d3a8",
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          style={{ flexShrink: 0 }}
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
        <span
          style={{
            fontSize: "12px",
            color: "#876f38",
            fontWeight: 700,
          }}
        >
          Population
        </span>
        <span
          data-testid="village-population-value"
          style={{
            marginLeft: "auto",
            fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
            fontFeatureSettings: '"tnum"',
            fontSize: "18px",
            fontWeight: 900,
            color: "#876f38",
          }}
        >
          {village.population.toLocaleString()}
          {/* 人口は「N人」表記。単位の「人」だけ本文フォントで小さく添える */}
          <span
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: "12px",
              fontWeight: 700,
              marginLeft: "2px",
            }}
          >
            {"人"}
          </span>
        </span>
      </div>

      {/* 建物一覧 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "9px",
        }}
      >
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
  const displayName = BUILDING_DISPLAY_NAMES[type];
  const color = BUILDING_COLORS[type];
  const testId = `building-${type}`;

  return (
    <div
      data-testid={testId}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "9px",
        fontSize: "13px",
      }}
    >
      <BuildingIcon type={type} color={color} />
      <span style={{ color: "#4a5663" }}>{displayName}</span>
      <span
        data-testid={`${testId}-level`}
        style={{
          marginLeft: "auto",
          fontWeight: 700,
          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
          fontFeatureSettings: '"tnum"',
          color: "#2c3744",
        }}
      >
        Lv.{level}
      </span>
    </div>
  );
}

// 建物種別ごとのアクセントカラー。活動種別のカラーと対応づけている
const BUILDING_COLORS: Record<BuildingType, string> = {
  smithy: "#e2883a",  // PRのカラー（鍛冶屋に合う暖かいオレンジ）
  house: "#4a8fd6",   // コミットのカラー（家に合う青）
  castle: "#c9a23f",  // Issueのカラー（城に合う金）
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
        <svg width="17" height="17" viewBox="0 0 17 17" style={{ flexShrink: 0 }}>
          <rect x="3" y="8" width="11" height="6" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="4" width="5" height="10" rx="1" fill={color} opacity="0.6" />
        </svg>
      );
    case "house":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" style={{ flexShrink: 0 }}>
          <path d="M8.5 3L3 8h2v5h9V8h2L8.5 3z" fill={color} opacity="0.5" />
        </svg>
      );
    case "castle":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" style={{ flexShrink: 0 }}>
          <rect x="4" y="6" width="9" height="8" fill={color} opacity="0.3" />
          <rect x="3" y="3" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="7" y="3" width="3" height="11" fill={color} opacity="0.6" />
          <rect x="12" y="3" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
    case "farm":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" style={{ flexShrink: 0 }}>
          <rect x="3" y="10" width="11" height="4" rx="1" fill={color} opacity="0.3" />
          <line x1="5" y1="10" x2="5" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="8.5" y1="10" x2="8.5" y2="4" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="12" y1="10" x2="12" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
        </svg>
      );
    case "library":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" style={{ flexShrink: 0 }}>
          <rect x="3" y="4" width="11" height="2" rx="0.5" fill={color} opacity="0.5" />
          <rect x="4" y="6" width="9" height="7" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="7" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="9" y="7" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
  }
}
